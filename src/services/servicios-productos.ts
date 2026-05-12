import type { CatalogResponse, ServicioCatalogo } from '@/types/catalog'

const DEFAULT_SOURCE = '/api/servicios-productos'

export async function getServiciosProductos(
  source = process.env.NEXT_PUBLIC_SERVICIOS_PRODUCTOS_URL ?? DEFAULT_SOURCE,
) {
  const response = await fetch(source, {
    headers: {
      Accept: 'application/json',
    },
  })

  if (!response.ok) {
    throw new Error('No fue posible obtener el catalogo de servicios.')
  }

  const payload = (await response.json()) as CatalogResponse

  return getServiciosFromPayload(payload)
}

export function getServiciosFromPayload(payload: CatalogResponse): ServicioCatalogo[] {
  return payload.data.allServiciosProductos.nodes.filter((servicio) => !servicio.eliminado)
}
