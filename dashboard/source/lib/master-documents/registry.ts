// Registered master documents. To add one, see master-templates/README.md.
import type {MasterTemplate} from './engine';
import {complianceMonitoringProgramme} from './compliance-monitoring-programme';
import {complianceProceduresDocument} from './compliance-procedures-document';
import {regulatoryBusinessPlan} from './regulatory-business-plan';
import {financialCrimeProcedures} from './financial-crime-procedures';
import {mitigationStatement} from './mitigation-statement';
import {organisationalStructureChart} from './organisational-structure-chart';

export const masterTemplates:MasterTemplate[]=[complianceMonitoringProgramme,complianceProceduresDocument,regulatoryBusinessPlan,financialCrimeProcedures,mitigationStatement,organisationalStructureChart];
export const masterTemplate=(id:string)=>masterTemplates.find(t=>t.id===id);
