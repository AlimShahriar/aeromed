
import { ArrowRight, ShieldCheck, Zap } from 'lucide-react'

function Hero() {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-slate-50"
    >
      {/* Background decoration */}
      <div className="absolute -right-40 -top-40 w-[600px] h-[600px] rounded-full bg-blue-100/60 blur-3xl" />

      <div className="relative max-w-7xl mx-auto px-6 py-24 grid lg:grid-cols-2 gap-16 items-center">

        {/* Left content */}
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-xs font-semibold tracking-wide">
            <span className="w-2 h-2 bg-blue-600 rounded-full" />
            NEXT-GENERATION MEDICAL DELIVERY
          </div>

          <h1 className="mt-8 text-5xl md:text-7xl font-bold tracking-tight text-slate-900 leading-[1.08]">
            Healthcare,
            <br />
            <span className="text-blue-600">
              Beyond Boundaries.
            </span>
          </h1>

          <p className="mt-7 text-lg leading-8 text-slate-500 max-w-xl">
            Delivering essential healthcare supplies through
            intelligent aerial logistics. Faster connections,
            smarter delivery, and a new perspective on access
            to medicine.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <button className="flex items-center gap-3 bg-blue-600 hover:bg-blue-700 text-white px-7 py-4 rounded-xl font-semibold transition shadow-lg shadow-blue-600/20">
              Explore Our Service
              <ArrowRight size={19} />
            </button>

            <button className="px-7 py-4 rounded-xl border border-slate-300 text-slate-700 hover:border-blue-500 hover:text-blue-600 font-semibold transition">
              Discover Our Mission
            </button>
          </div>

          {/* Trust indicators */}
          <div className="mt-12 flex flex-wrap gap-8">
            <div className="flex items-center gap-3">
              <ShieldCheck className="text-blue-600" size={23} />
              <span className="text-sm text-slate-600">
                Precision-driven delivery
              </span>
            </div>

            <div className="flex items-center gap-3">
              <Zap className="text-blue-600" size={23} />
              <span className="text-sm text-slate-600">
                Intelligent logistics
              </span>
            </div>
          </div>
        </div>

        {/* Right visual */}
        <div className="relative flex items-center justify-center min-h-[400px]">

          <div className="absolute w-[420px] h-[420px] rounded-full border border-blue-200" />
          <div className="absolute w-[320px] h-[320px] rounded-full border border-blue-200/70" />

          <div className="absolute w-[240px] h-[240px] rounded-full bg-blue-100/70 blur-2xl" />

          <img
            src="/images/aeromed-drone.png"
            alt="AeroMed autonomous medical delivery drone"
            className="relative z-10 w-full max-w-[560px] object-contain drop-shadow-2xl"
          />

          {/* Floating information */}
          <div className="absolute top-10 right-0 z-20 bg-white/90 backdrop-blur-md border border-slate-200 shadow-xl rounded-xl px-5 py-4">
            <p className="text-xs text-slate-400 font-medium">
              DELIVERY SYSTEM
            </p>
            <p className="text-lg font-bold text-slate-900 mt-1">
              Autonomous
            </p>
            <p className="text-xs text-blue-600 mt-1">
              Aerial logistics
            </p>
          </div>

          <div className="absolute bottom-8 left-0 z-20 bg-white/90 backdrop-blur-md border border-slate-200 shadow-xl rounded-xl px-5 py-4">
            <p className="text-xs text-slate-400 font-medium">
              INITIAL SERVICE TARGET
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              400m
            </p>
            <p className="text-xs text-slate-500">
              Proposed delivery radius
            </p>
          </div>

        </div>
      </div>
    </section>
  )
}

export default Hero
