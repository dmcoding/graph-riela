export type CatalogResponse = {
  data: {
    allServiciosProductos: {
      nodes: ServicioCatalogo[]
    }
  }
}

export type AmbitoCatalogo = {
  idAmbito: number
  desAmbito: string
  claveAmbito: string
  eliminado: boolean
}

export type PerfilProductoCatalogo = {
  idPerfilProducto: number
  clavePerfilProducto: string
  nombre: string
  eliminado: boolean
}

export type ProductoServicioCatalogo = {
  idProductoServicio: number
  claveProductoServicio: string
  nombre: string
  descripcion?: string
  subproducto: boolean
  eliminado: boolean
  perfilesProducto?: PerfilProductoCatalogo[]
}

export type ServicioCatalogo = {
  idServicio: number
  identificador: string
  version: number
  nombre: string
  descripcionTecnica?: string
  descripcionUsuario?: string
  eliminado: boolean
  ambito?: AmbitoCatalogo
  productosServicio?: ProductoServicioCatalogo[]
  dependencias?: unknown[]
}
