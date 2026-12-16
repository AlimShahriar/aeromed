import { useState } from 'react'
import { ArrowRight, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

function Hero() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  function handleSearch(event) {
    event.preventDefault()
    const search = query.trim()
    navigate(search ? `/medicines?q=${encodeURIComponent(search)}` : '/medicines')
  }

  return (
    <section className="hero-section" id="home">
      <div className="section-shell storefront-hero-layout">
        <div className="storefront-hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-rule" />
            AeroMed medicine marketplace · Bangladesh
          </p>
          <h1>Find the medicine you need.</h1>
          <p className="storefront-hero-intro">
            Search the catalogue by medicine, generic name or manufacturer.
          </p>
          <form
            className="storefront-search"
            role="search"
            onSubmit={handleSearch}
          >
            <Search size={20} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="What medicine are you looking for?"
              aria-label="Search the medicine catalogue"
            />
            <button type="submit">
              Search <ArrowRight size={17} />
            </button>
          </form>
        </div>
      </div>
    </section>
  )
}

export default Hero
