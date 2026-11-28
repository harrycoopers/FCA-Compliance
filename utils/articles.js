'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { toSchema } = require('../data/faqs');
const collection = require('../config/article-collection.json');
const guides = require('../config/guide-content.json');
const pages = require('../config/seo-pages.json');
const release = require('../config/release');
const { guideText } = require('./guide-editorial');
const { pageMetadata } = require('./page-metadata');
const groups = {
  authorisation: 'FCA authorisation application assistance for motor dealers',
  finance: 'Motor finance for dealerships',
  reporting: 'CCR009 return assistance for motor dealers'
};
const directory = path.join(__dirname, '../config/articles');
const published = {};
for (const file of fs.readdirSync(directory).filter(name => name.endsWith('.json')).sort()) {
  const article = require(path.join(directory, file));
  if (article.status !== 'published') continue;
  const slug = file.slice(0, -5);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !Object.hasOwn(groups, article.group)) throw Error('Invalid public article: ' + file);
  const url = '/articles/' + slug;
  published[url] = { ...article, url };
}

const hub = '/articles';
const categories = Object.entries(collection).map(([id, topics]) => ({
  id,
  label: groups[id],
  sections: Object.entries(topics).map(([label, slugs]) => ({
    label,
    articles: slugs.map(slug => published[hub + '/' + slug]).filter(Boolean)
  })).filter(section => section.articles.length)
})).filter(category => category.sections.length);
const linkedArticles = new Set();
for (const category of categories) {
  for (const section of category.sections) {
    for (const article of section.articles) {
      if (article.group !== category.id || linkedArticles.has(article.url)) {
        throw Error('Incorrect category or duplicate article in collection: ' + article.url);
      }
      linkedArticles.add(article.url);
    }
  }
}
for (const url of Object.keys(published)) {
  if (!linkedArticles.has(url)) throw Error('Published article missing from collection: ' + url);
}
const articlePages = { [hub]: {
  title: 'Articles for UK Motor Dealers | 009 Compliance',
  description: 'Practical decisions for UK dealers about FCA application support, lender and broker agreements, and preparing a CCR009 return.',
  lastmod: Object.values(published).map(article => article.modified).sort().at(-1) || '2026-11-25'
} };
for (const article of Object.values(published)) articlePages[article.url] = { title: article.metaTitle, description: article.description, lastmod: article.modified };

const ukDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });
function readNextCard(href, showPrice) {
  const article = published[href];
  const guide = guides[href];
  const page = pages[href] || articlePages[href];
  const destination = article || guide || page;
  if (!destination) throw Error('Unknown article recommendation: ' + href);

  const title = article ? article.title : guide ? guideText(guide.title) : pageMetadata(page, showPrice).title;
  const publication = release.resolve(destination.published);
  const hasPublication = release.isDate(publication);
  const date = hasPublication ? publication : release.resolve(destination.modified || destination.lastmod);
  const dateLabel = release.isDate(date) ? (hasPublication ? '' : 'Updated ') + ukDate.format(new Date(date + 'T00:00:00Z')) : '';

  // Derive the artwork from the destination so its cover survives reordering.
  const seed = createHash('sha256').update(href).digest();
  const texture = ['contours', 'waves', 'rays'][seed[0] % 3];
  const artwork = `--cover-hue:${203 + seed[1] % 34};--cover-x:${seed[2] % 101}%;--cover-y:${seed[3] % 101}%;--cover-angle:${seed[4]}deg`;
  return { href, title, date, dateLabel, texture, artwork };
}

// Author-supplied editorial links. EJS escapes the text and attributes separately.
function inlineParts(text) {
  const parts = [];
  let offset = 0;
  for (const match of text.matchAll(/\[([^\]]+)\]\((https:\/\/[^\s)]+|\/(?!\/)[^\s)]*)\)/g)) {
    parts.push({ text: text.slice(offset, match.index) }, { text: match[1], href: match[2] });
    offset = match.index + match[0].length;
  }
  parts.push({ text: text.slice(offset) });
  return parts;
}

function schema(article, origin, organization) {
  const url = origin + article.url;
  return [
    { '@context': 'https://schema.org', '@type': 'Article', '@id': url + '#article', headline: article.title,
      description: article.description, author: { '@type': 'Organization', name: organization.name, '@id': organization['@id'] },
      publisher: { '@id': organization['@id'] }, mainEntityOfPage: { '@id': url + '#webpage' },
      dateModified: article.modified, ...(article.published ? { datePublished: article.published } : {}), image: organization.logo, inLanguage: 'en-GB' },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', '@id': url + '#breadcrumb',
      itemListElement: [['Home', '/'], ['Articles', hub], [groups[article.group], hub + '#' + article.group], [article.title, article.url]].map(([name, route], index) => ({ '@type': 'ListItem', position: index + 1, name, item: origin + route })) },
    toSchema(article.faqs)
  ];
}

module.exports = { hub, groups, categories, published, articlePages, readNextCard, inlineParts, schema };
