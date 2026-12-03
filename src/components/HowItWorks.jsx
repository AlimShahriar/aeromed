import {
  ShoppingCart,
  ClipboardCheck,
  PackageCheck,
  Plane,
  MapPin,
} from 'lucide-react'

const steps = [
  {
    number: '01',
    icon: ShoppingCart,
    title: 'Place an Order',
    description:
      'Browse available medicines, add your required items to the cart, and submit your delivery request.',
  },
  {
    number: '02',
    icon: ClipboardCheck,
    title: 'Order Verification',
    description:
      'The AeroMed team reviews the order, verifies medicine availability, and confirms the delivery request.',
  },
  {
    number: '03',
    icon: PackageCheck,
    title: 'Medicine Preparation',
    description:
      'Approved medicines are prepared and securely packed for the assigned delivery mission.',
  },
  {
    number: '04',
    icon: Plane,
    title: 'Drone Dispatch',
    description:
      'An authorized operator prepares and dispatches the drone for the approved delivery mission.',
  },
  {
    number: '05',
    icon: MapPin,
    title: 'Track and Receive',
    description:
      'Customers can monitor delivery progress and receive their medicine at the designated location.',
  },
]

function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-slate-50 py-24">
      <div className="max-w-7xl mx-auto px-6">

        <div className="max-w-2xl mb-16">
          <p className="text-sm font-bold tracking-[0.2em] text-blue-600 uppercase mb-4">
            The Process
          </p>

          <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 mb-6">
            From pharmacy to your doorstep.
          </h2>

          <p className="text-lg leading-8 text-slate-600">
            A structured delivery process that connects customers,
            medicine preparation, and authorized drone operations.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          {steps.map((step) => {
            const Icon = step.icon

            return (
              <div
                key={step.number}
                className="relative bg-white border border-slate-200 rounded-2xl p-6"
              >
                <div className="flex items-center justify-between mb-8">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Icon size={23} />
                  </div>

                  <span className="text-3xl font-bold text-slate-100">
                    {step.number}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 mb-3">
                  {step.title}
                </h3>

                <p className="text-sm text-slate-600 leading-6">
                  {step.description}
                </p>
              </div>
            )
          })}
        </div>

      </div>
    </section>
  )
}

export default HowItWorks