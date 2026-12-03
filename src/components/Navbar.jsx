
import { Link } from 'react-router-dom'
import { Plane, Menu } from 'lucide-react'

function Navbar() {
  return (
    <nav className="w-full bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">

        {/* Brand */}
        <Link to="/" className="flex items-center gap-2">
          <div className="bg-blue-600 text-white p-2 rounded-lg">
            <Plane size={23} />
          </div>

          <span className="text-2xl font-bold tracking-tight text-slate-900">
            Aero<span className="text-blue-600">Med</span>
          </span>
        </Link>

        {/* Navigation links */}
        <div className="hidden md:flex items-center gap-9 text-sm font-medium text-slate-600">
          <a href="#home" className="hover:text-blue-600 transition">Home</a>
          <a href="#about" className="hover:text-blue-600 transition">About</a>
          <a href="#how-it-works" className="hover:text-blue-600 transition">How It Works</a>
          <a href="#contact" className="hover:text-blue-600 transition">Contact</a>
        </div>

        {/* Authentication */}
        <div className="hidden md:flex items-center gap-3">
          <Link
            to="/login"
            className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-blue-600"
          >
            Login
          </Link>

          <Link
            to="/register"
            className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition"
          >
            Sign Up
          </Link>
        </div>

        {/* Mobile menu icon */}
        <button className="md:hidden text-slate-700">
          <Menu size={25} />
        </button>

      </div>
    </nav>
  )
}

export default Navbar
