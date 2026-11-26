import { t } from 'fyo';
import { reports } from 'reports';
import { getDocTypes } from 'src/frappe/doctypes';
import type { RouteLocationNormalized } from 'vue-router';

const recordParam = (value: unknown) =>
  typeof value === 'string' ? value : '';

export function setBooksTabTitle(route: RouteLocationNormalized) {
  const brand = window.frappe?.boot?.books_branding?.name || 'Frappe Books';
  const params = route.params;
  const reportName = recordParam(params.reportClassName || params.reportName);
  const schemaName = recordParam(params.schemaName);
  const record = recordParam(params.name);
  let title: string | undefined;

  if (reportName) {
    title = reports[reportName as keyof typeof reports]?.title;
    if (title && route.name === 'ReportPrintView') title = t`Print ${title}`;
  } else if (schemaName) {
    const label =
      getDocTypes().find(({ schema }) => schema.name === schemaName)?.schema
        .label ||
      schemaName
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2');
    if (route.name === 'ListView') {
      title = recordParam(params.pageTitle) || label;
    } else if (route.name === 'PrintView') {
      title = record ? t`Print ${label} · ${record}` : t`Print ${label}`;
    } else if (record) {
      title = record.startsWith('new-')
        ? t`New ${label}`
        : `${label} · ${record}`;
    }
  } else if (route.path === '/') {
    const boot = window.frappe?.boot;
    const role = boot?.books_workspace_role;
    title = boot?.books_owner_dashboard
      ? t`Owner dashboard`
      : role
        ? t`${role} dashboard`
        : t`Dashboard`;
  } else if (route.path === '/get-started') {
    title = t`Get Started`;
  } else if (typeof route.name === 'string') {
    title = t`${route.name}`;
  }

  document.title = title ? `${title} | ${brand}` : brand;
}
