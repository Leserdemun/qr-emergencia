export function fechaCorta(fecha) {
  if (!fecha) return '—';
  return new Date(fecha).toLocaleString('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/Mexico_City'
  });
}
