'use strict';
const contactDetails = require('../config/contact');
const { people, organization, identity } = require('./site-identity');
const navigation = require('./guide-navigation');
const { toSchema } = require('../data/faqs');
const pages = require('./public-pages');
const articles = require('./articles');
const guides = require('../config/guide-content.json');
const { paragraphParts } = require('./guide-links');
const { guideText } = require('./guide-editorial');
const guideTitles = Object.fromEntries(Object.entries(guides).map(([url, guide]) => [url, guide.title]));
const { pageMetadata } = require('./page-metadata');
const assets = require('../config/asset-manifest.json');
const release = require('../config/release');
const offerLinks = require('../config/guide-offer-links.json');
const experience = require('../config/guide-experience.json');
const testimonials = require('../data/testimonials');
const downloads = require('../config/downloads.json');
const offer = require('../config/offer');
const campaign = require('../config/campaign');
const origin = new URL(process.env.CANONICAL_BASE_URL || 'https://009compliance.com').origin;
const indexable = new Set(Object.keys(pages));
const serialize = value => JSON.stringify(value).replace(/</g, '\\u003c');
const assetPath = value => assets[value.split('?')[0]] || value;
const normalPath = value => value.toLowerCase().replace(/\/+$/, '') || '/';
const xml = value => value.replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));

function publicSeo(req, res, next) {
  const canonicalPath = normalPath(req.path);
  if (['GET', 'HEAD'].includes(req.method) && indexable.has(canonicalPath)) {
    // Restrict domain redirects to known production hosts; previews stay usable.
    // Preserve the query verbatim, including advertising IDs and referral state.
    const hostname = req.hostname.toLowerCase();
    const live = hostname === '009compliance.com' || hostname === 'www.009compliance.com';
    const wrongOrigin = live && (req.protocol !== new URL(origin).protocol.slice(0, -1) || hostname !== new URL(origin).hostname);
    if (req.path !== canonicalPath || wrongOrigin) {
      const queryAt = req.originalUrl.indexOf('?');
      const query = queryAt < 0 ? '' : req.originalUrl.slice(queryAt);
      return res.redirect(301, (live ? origin : '') + canonicalPath + query);
    }
  }
  if (!indexable.has(req.path) && !/^\/(?:build|css|js|fonts|images)\//.test(req.path) && !['/robots.txt', '/sitemap.xml', '/llms.txt', '/favicon.ico', '/logo-dark.png', '/logo-light.png'].includes(req.path)) {
    res.set('X-Robots-Tag', 'noindex, follow');
  }
  // HTML is personalized when signed in: never publicly cache it.
  if (indexable.has(req.path) || /^\/(?:login|register|dashboard|reports|forgot-password|reset-password|verify-email|unsubscribe)(?:\/|$)/.test(req.path)) {
    res.set('Cache-Control', 'private, no-cache');
  }
  next();
}

function templateSeo(req, res, next) {
  res.locals.guideNavigation = navigation;
  res.locals.organization = organization(origin);
  res.locals.assetPath = assetPath;
  res.locals.jsonLd = serialize;
  const render = res.render;
  res.render = function(view, options, callback) {
    if (typeof options === 'function') { callback = options; options = {}; }
    const data = { ...res.locals, ...options };
    const page = pages[req.path];
    const valid = Boolean(page) && res.statusCode === 200;
    const guide = valid ? guides[req.path] : null;
    if (valid) {
      const metadata = pageMetadata(page, data.campaign);
      data.pageTitle = metadata.title;
      data.pageDescription = metadata.description;
      if (Object.hasOwn(articles.published, req.path)) {
        data.pageSchema = articles.schema(articles.published[req.path], origin, data.organization);
        data.ogType = 'article';
      }
      if (req.path === '/about') {
        data.team = people(origin);
        data.pageSchema = data.team.map(person => ({ '@context': 'https://schema.org', ...person }));
      }
      if (req.path === navigation.hub) {
        const items = navigation.hubGroups.flatMap(group => group.links);
        data.pageSchema = [{ '@context': 'https://schema.org', '@type': 'ItemList',
          '@id': origin + navigation.hub + '#list', numberOfItems: items.length,
          itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.title, url: origin + item.href })) }];
      }
      if (guide) {
        data.guide = guide;
        data.guideText = guideText;
        data.guidePath = req.path;
        data.guideParagraphParts = (sectionId, index, text) => paragraphParts(req.path, sectionId, index, text);
        data.guideTitles = guideTitles;
        const dateLabel = value => release.isDate(value) ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(value + 'T12:00:00Z')) : value;
        const published = release.resolve(guide.published), modified = release.resolve(guide.modified);
        data.guideModified = modified;
        data.guideReviewedLabel = dateLabel(guide.reviewed);
        data.guideModifiedLabel = modified ? dateLabel(modified) : '';
        data.guideDateLabel = dateLabel;
        // Offer links use a descriptive anchor rotated by the guide's position in the registry.
        data.guideOfferAnchor = offerLinks.anchors[Object.keys(guides).indexOf(req.path) % offerLinks.anchors.length];
        data.guideOfferBanner = guide.group === 'fca' && !offerLinks.bannerExcluded.includes(req.path);
        // Template placements (config/guide-experience.json). The fixed-fee offer card appears only on the
        // listed FCA authorisation guides; every other guide gets its own relevant help box.
        const placement = experience.guides[req.path] || {};
        const showOffer = experience.offerGuides.includes(req.path);
        data.guideExperience = {
          showOffer,
          offerAfter: showOffer ? placement.offerAfter || guide.sections.at(-1).id : null,
          compactOffer: showOffer && placement.compactOffer !== false,
          helpAfter: showOffer ? null : placement.helpAfter || guide.sections.at(-1).id,
          help: experience.help[guide.group] || experience.help.ongoing,
          testimonial: Number.isInteger(placement.testimonial) ? testimonials.reviews[placement.testimonial] : null,
          testimonialAfter: placement.testimonialAfter || null,
          timeline: placement.timeline || [],
          timelineBullets: placement.timelineBullets || [],
          figures: placement.figures || {},
          downloads: Object.fromEntries(Object.entries(placement.downloads || {}).map(([sectionId, name]) => [sectionId, { name, ...downloads.files[name] }]))
        };
        const authorAnchor = Object.hasOwn(identity.guideAuthors, req.path) ? identity.guideAuthors[req.path] : identity.defaultGuideAuthor;
        data.author = guide.organisationByline ? undefined : people(origin).find(person => person.url === origin + '/about#' + authorAnchor);
        data.guideFaqs = guide.faqs.map(faq => ({ question: guideText(faq.question), answer: guideText(faq.answer), feeNote: faq.feeNote ? (typeof faq.feeNote === 'object' ? faq.feeNote : guide.feeNote || null) : null }));
        data.pageSchema = [
          { '@context': 'https://schema.org', '@type': 'Article', '@id': origin + req.path + '#article',
            headline: guide.title, description: data.pageDescription,
            author: data.author || { '@type': 'Organization', '@id': origin + '/#organization', name: data.organization.name },
            image: data.organization.logo, ...(release.isDate(published) ? { datePublished: published } : {}),
            ...(release.isDate(modified) ? { dateModified: modified } : {}),
            mainEntityOfPage: { '@id': origin + req.path + '#webpage' }, inLanguage: 'en-GB',
            publisher: { '@id': origin + '/#organization' },
            citation: guide.sources.map(source => source.href) }
        ];
        data.pageSchema.push(toSchema(data.guideFaqs.map(({ question, answer }) => ({ question, answer }))));
        data.guideBreadcrumbs = [
          { name: 'Home', path: '/' },
          { name: 'Motor dealer guides', path: navigation.hub },
          { name: guide.title, path: req.path }
        ];
        data.pageSchema.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList',
          '@id': origin + req.path + '#breadcrumb', itemListElement: data.guideBreadcrumbs.map((item, index) => ({
            '@type': 'ListItem', position: index + 1, name: item.name, item: origin + item.path
          })) });
        data.guideBookingTopic = guide.group === 'ccr' ? 'ccr009' : guide.group === 'fca' ? 'authorisation' : 'ongoing';
        data.guideBookingHref = contactDetails.phoneHref;
        data.guideBookingLabel = 'Call Us';
        data.guideBookingLabel = guideText(data.guideBookingLabel);
        data.ogType = 'article';
      }
      data.canonicalUrl = origin + req.path;
      data.robots = 'index,follow,max-image-preview:large';
      const schemas = (Array.isArray(data.pageSchema) ? data.pageSchema : data.pageSchema ? [data.pageSchema] : []).slice();
      const websiteId = origin + '/#website';
      schemas.push({ '@context': 'https://schema.org', '@type': req.path === navigation.hub ? 'CollectionPage' : 'WebPage',
        ...(req.path === navigation.hub ? { mainEntity: { '@id': origin + navigation.hub + '#list' } } : {}), '@id': data.canonicalUrl + '#webpage', url: data.canonicalUrl,
        name: data.pageTitle, description: data.pageDescription, inLanguage: 'en-GB', isPartOf: { '@id': websiteId }, publisher: { '@id': origin + '/#organization' } });
      if (req.path === '/') schemas.push({ '@context': 'https://schema.org', '@type': 'WebSite', '@id': websiteId, url: origin + '/', name: '009 Compliance', inLanguage: 'en-GB', publisher: { '@id': origin + '/#organization' } });
      if (req.path !== '/' && !schemas.some(s => s['@type'] === 'BreadcrumbList')) {
        schemas.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', '@id': data.canonicalUrl + '#breadcrumb', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: origin + '/' },
          { '@type': 'ListItem', position: 2, name: data.pageTitle.split(' | ')[0], item: data.canonicalUrl }
        ] });
      }
      if (page.service && !schemas.some(s => s['@type'] === 'Service')) schemas.push({ '@context': 'https://schema.org', '@type': 'Service', '@id': data.canonicalUrl + '#service', name: page.service, url: data.canonicalUrl,
        description: data.pageDescription, provider: { '@id': origin + '/#organization' }, areaServed: { '@type': 'Country', name: 'United Kingdom' }, audience: { '@type': 'BusinessAudience', audienceType: 'Motor dealers' } });
      data.pageSchema = schemas;
    } else {
      const utility = { login: 'Client Login', register: 'Create Your Client Account', forgot_password: 'Forgotten Password', reset_password: 'Reset Your Password', '404': 'Page Not Found', verify_email_notice: 'Check Your Email' };
      data.pageTitle = `${utility[view] || 'Client Portal'} | 009 Compliance`;
      data.pageDescription = res.statusCode === 404 ? 'This page could not be found. Explore 009 Compliance services or contact our team.' : 'Access and manage your 009 Compliance client account.';
      data.robots = 'noindex,follow';
      data.canonicalUrl = '';
      data.pageSchema = [];
      res.set('X-Robots-Tag', 'noindex, follow');
      res.set('Cache-Control', 'private, no-store');
    }
    data.ogTitle = data.pageTitle;
    data.ogDescription = data.pageDescription;
    if (!data.ogType || page?.service) data.ogType = 'website';
    return render.call(this, guide ? 'seo_guide' : view, data, callback);
  };
  next();
}

function robots(req, res) {
  res.type('text/plain').send(`User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
}
// Pages marked "campaign" in config/seo-pages.json show the price, so they genuinely
// change on the day a campaign phase begins: their lastmod follows that date.
function sitemapXml(base = origin, state = campaign.state()) {
  const phaseDate = state.phase === 'sale' ? state.startIso.slice(0, 10) : state.phase === 'after' ? state.afterFromDateIso : '';
  const lastmod = p => { const own = release.resolve(guides[p]?.modified || pages[p].lastmod); return pages[p].campaign && phaseDate > own ? phaseDate : own; };
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + [...indexable].map(p => `  <url><loc>${xml(base + p)}</loc><lastmod>${xml(lastmod(p))}</lastmod></url>`).join('\n') + '\n</urlset>\n';
}
function sitemap(req, res) {
  res.type('application/xml').send(sitemapXml());
}
function llms(req, res) {
  const link = path => '- [' + (guides[path]?.title || pages[path].title.split(' | ')[0]) + '](' + origin + path + ')';
  const services = Object.keys(pages).filter(path => pages[path].service);
  const c = campaign.state();
  // The same sentences as the visible pages and /ai-info, from the same config.
  const pricing = ['', '## Pricing and who does what',
    ...(c.showPrice ? ['- ' + c.summary + ' ' + offer.paymentSentence] : ['- Contact 009 Compliance for the current price and terms before starting an application. ' + offer.fcaFeeStatement]),
    '- ' + offer.whoDoesWhat, '- ' + offer.afterAuthorisationSentence];
  res.type('text/plain').send(['# 009 Compliance', '', '> 009 Compliance is the trading name of 009 Compliance Ltd. ' + organization(origin).description,
    '', '## Company reference', link('/ai-info'), ...pricing,
    '', '## Articles', '- [Articles for UK motor dealers](' + origin + articles.hub + '): Buyer questions, service comparisons, worked examples and practical checklists for UK motor dealers.',
    '', '## Services', ...[...new Set(['/services', ...services, '/pricing'])].map(link),
    '', '## Guides', link(navigation.hub), link(navigation.overview),
    ...navigation.groups.flatMap(group => ['', '### ' + group.title, ...group.links.map(item => link(item.href))]), ''].join('\n'));
}
module.exports = { publicSeo, templateSeo, robots, sitemap, sitemapXml, llms, assetPath };
