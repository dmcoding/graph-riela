import ServiciosGraph from '@/components/graph/ServiciosGraph'

export default function Home() {
  return (
    <main className="min-h-screen bg-[#EDF3F0] text-slate-950">
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        <header className="overflow-hidden rounded-[2rem] bg-[#006341] text-white shadow-2xl shadow-emerald-950/20">
          <div className="grid gap-8 p-6 md:grid-cols-[1fr_auto] md:p-10">
            <div className="max-w-4xl">
              <div className="inline-flex rounded-full bg-white/12 px-4 py-2 text-xs font-bold uppercase tracking-[0.24em]">
                INEGI | Catalogo de servicios
              </div>
              <h1 className="mt-6 text-4xl font-bold tracking-tight md:text-6xl">
                Grafica de servicios, productos y perfiles
              </h1>
              <p className="mt-5 max-w-3xl text-base leading-7 text-emerald-50 md:text-lg">
                Visualizacion jerarquica por ambito institucional: cada ambito conecta con sus servicios,
                productosServicio y perfilesProducto, usando colores por tipo de nodo.
              </p>
            </div>

            <div className="flex items-end md:justify-end">
              <div className="rounded-3xl border border-white/20 bg-white/10 p-5 backdrop-blur">
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-100">Fuente</p>
                <p className="mt-2 text-2xl font-bold">/api/servicios-productos</p>
                <p className="mt-3 max-w-xs text-sm leading-6 text-emerald-50">
                  El servicio de datos esta aislado para cambiar a un endpoint real cuando exista la API.
                </p>
              </div>
            </div>
          </div>
        </header>

        <ServiciosGraph />
      </section>
    </main>
  )
}
