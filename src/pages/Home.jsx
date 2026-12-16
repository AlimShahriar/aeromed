import '../home.css'
import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import MedicineShowcase from '../components/MedicineShowcase'
import Footer from '../components/Footer'

function Home() {
  return (
    <div className="aero-home">
      <Navbar />
      <main>
        <Hero />
        <MedicineShowcase />
      </main>
      <Footer />
    </div>
  )
}

export default Home
