import { ShieldCheck, Clock, MapPin } from 'lucide-react'

const features = [
  {
    icon: Clock,
    title: 'Faster Delivery',
    description: 'Reduce delivery time by using direct aerial routes instead of relying entirely on road networks.',
  },
  {
    icon: ShieldCheck,
    title: 'Reliable Handling',
    description: 'A delivery concept designed around secure medicine handling and controlled operations.',
  },
  {
    icon: MapPin,
    title: 'Targeted Coverage',
    description: 'An initial proposed service radius of 400 metres around the designated launch point.',
  },
]

function About() {
  return (
    <section id="about" className="bg-white py-24">
      <div className="max-w-7xl mx-auto px-6">

        <div className="max-w-2xl mb-14">
          <p className="text-sm font-bold tracking-[0.2em] text-blue-600 uppercase mb-4">
            About AeroMed
          </p>

          <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 mb-6">
            Bringing essential healthcare closer.
          </h2>

          <p className="text-lg leading-8 text-slate-600">
            AeroMed explores the use of drone technology to make medicine
            delivery faster and more accessible. By combining aerial logistics
            with a digital ordering platform, we aim to develop a smarter
            approach to last-mile healthcare delivery.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {features.map((feature) => {
            const Icon = feature.icon

            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-slate-200 p-8 hover:border-blue-300 transition"
              >
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-6">
                  <Icon size={24} />
                </div>

                <h3 className="text-xl font-bold text-slate-900 mb-3">
                  {feature.title}
                </h3>

                <p className="text-slate-600 leading-7">
                  {feature.description}
                </p>
              </div>
            )
          })}
        </div>

      </div>
    </section>
  )
}

export default About