import { Mail, MapPin, Send } from 'lucide-react'

function Contact() {
  return (
    <section id="contact" className="bg-white py-24">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">

          <div>
            <p className="text-sm font-bold tracking-[0.2em] text-blue-600 uppercase mb-4">
              Get in Touch
            </p>

            <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 mb-6">
              Let's build a faster way to deliver healthcare.
            </h2>

            <p className="text-lg text-slate-600 leading-8 mb-10">
              Have questions about AeroMed or our medical delivery concept?
              We'd like to hear from you.
            </p>

            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Mail size={22} />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Email</p>
                  <p className="font-semibold text-slate-900">Contact email coming soon</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <MapPin size={22} />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Project Location</p>
                  <p className="font-semibold text-slate-900">Chattogram, Bangladesh</p>
                </div>
              </div>
            </div>
          </div>

          <form
            onSubmit={(event) => event.preventDefault()}
            className="bg-slate-50 border border-slate-200 rounded-2xl p-8 space-y-5"
          >
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Your Name
              </label>
              <input
                type="text"
                placeholder="Enter your name"
                className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Email Address
              </label>
              <input
                type="email"
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Subject
              </label>
              <input
                type="text"
                placeholder="What is this about?"
                className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Message
              </label>
              <textarea
                rows="4"
                placeholder="Write your message..."
                className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500 resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 transition"
            >
              Send Message
              <Send size={17} />
            </button>

            <p className="text-xs text-slate-400 text-center">
              Contact form submission will be connected to the backend later.
            </p>
          </form>

        </div>
      </div>
    </section>
  )
}

export default Contact