import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import About from '../components/About'
import HowItWorks from '../components/HowItWorks'
import Contact from '../components/Contact'
import Footer from '../components/Footer'

function Home() {
  return (
    <>
      <Navbar />
      <main>
  <Hero />
<About />
<HowItWorks />
<Contact />
      </main>
      <Footer />
    </>
  )
}

export default Home