import { Plane } from 'lucide-react'

function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-400">
      <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4">

        <div className="flex items-center gap-2">
          <Plane size={20} className="text-blue-500" />
          <span className="text-lg font-bold text-white">
            Aero<span className="text-blue-500">Med</span>
          </span>
        </div>

        <p className="text-sm text-center">
          Healthcare, Beyond Boundaries.
        </p>

        <p className="text-xs">
          © {new Date().getFullYear()} AeroMed. All rights reserved.
        </p>

      </div>
    </footer>
  )
}

export default Footer