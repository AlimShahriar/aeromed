import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const visionIdeas = [
  {
    title: 'Innovation',
    description:
      'Our ambition to pioneer drone-based delivery in Bangladesh. We are exploring how this idea could make essential products more accessible.',
    position: { left: '42.4%', top: '38.3%' },
  },
  {
    title: 'Speed',
    description:
      'A vision for faster, smarter delivery of food and essential products, with the potential to reduce delays and improve convenience.',
    position: { left: '66.6%', top: '38.5%' },
  },
  {
    title: 'Emergency response',
    description:
      'Bringing essential medicines and supplies to people affected by floods, disasters and emergencies, especially when roads become inaccessible.',
    position: { left: '37.7%', top: '46%' },
  },
  {
    title: 'Who we are',
    description:
      'Students, aspiring engineers and innovators working to build something meaningful, learn new technology and explore ideas that could serve Bangladesh.',
    position: { left: '69.8%', top: '46.6%' },
  },
]

function AboutPage() {
  const [reducedMotion, setReducedMotion] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  const [phase, setPhase] = useState(reducedMotion ? 'ready' : 'intro')
  const [activePropeller, setActivePropeller] = useState(
    reducedMotion ? visionIdeas.length - 1 : -1
  )
  const [revealedPointCount, setRevealedPointCount] = useState(
    reducedMotion ? visionIdeas.length : 0
  )
  const contentVisible = phase === 'transitioning' || phase === 'ready'

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handlePreferenceChange = () => {
      setReducedMotion(preference.matches)
      if (preference.matches) {
        setActivePropeller(visionIdeas.length - 1)
        setRevealedPointCount(visionIdeas.length)
        setPhase('ready')
      }
    }

    preference.addEventListener('change', handlePreferenceChange)
    return () => preference.removeEventListener('change', handlePreferenceChange)
  }, [])

  useEffect(() => {
    if (reducedMotion) return undefined

    if (phase === 'intro') {
      const entranceDuration = 1100
      const propellerInterval = 820
      const timers = visionIdeas.map((_, index) =>
        window.setTimeout(
          () => {
            setActivePropeller(index)
            setRevealedPointCount(index + 1)
          },
          entranceDuration + index * propellerInterval
        )
      )
      timers.push(
        window.setTimeout(
          () => setPhase('transitioning'),
          entranceDuration + visionIdeas.length * propellerInterval + 400
        )
      )
      return () => timers.forEach(window.clearTimeout)
    }

    if (phase === 'transitioning') {
      const timer = window.setTimeout(() => setPhase('ready'), 850)
      return () => window.clearTimeout(timer)
    }

    return undefined
  }, [phase, reducedMotion])

  return (
    <div className="aero-home aero-about">
      <Navbar />
      {phase !== 'ready' && (
        <section
          className={`about-intro-stage about-intro-stage--${phase}`}
          aria-hidden="true"
        >
          <div className="about-intro-copy">
            <p className="eyebrow">
              <span className="eyebrow-rule" />
              About AeroMed
            </p>
            <h1>A new perspective on access.</h1>
            <ol className="about-intro-points">
              {visionIdeas.map((idea, index) => (
                <li
                  className={
                    index < revealedPointCount ? 'is-visible' : undefined
                  }
                  key={idea.title}
                >
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <div>
                    <h2>{idea.title}</h2>
                    <p>{idea.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="about-intro-drone-visual" aria-hidden="true">
            <div className="about-drone-composition">
              <img src="/images/drone-flight.webp" alt="" fetchPriority="high" />
              {visionIdeas.map((idea, index) => (
                <span
                  className={[
                    'about-propeller-marker',
                    index < activePropeller ? 'is-activated' : '',
                    index === activePropeller ? 'is-active' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  key={idea.title}
                  style={idea.position}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {contentVisible && (
        <main
          className={`section-shell about-layout ${
            phase === 'transitioning' ? 'about-layout--revealing' : ''
          }`}
        >
          <section className="about-content" aria-labelledby="about-title">
            <p className="eyebrow">
              <span className="eyebrow-rule" />
              About AeroMed
            </p>
            <h1 id="about-title">
              Imagining more connected ways to reach what matters.
            </h1>
            <p className="about-intro">
              AeroMed is an educational project by students, aspiring engineers
              and innovators exploring how technology could make essential
              products more accessible in Bangladesh. Drone-based delivery is
              an ambition we are exploring, not a service we currently operate.
            </p>

            <ol className="about-ideas" aria-label="Four ideas behind AeroMed">
              {visionIdeas.map((idea, index) => (
                <li className="about-idea" key={idea.title}>
                  <span className="about-idea-index">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h2>{idea.title}</h2>
                    <p>{idea.description}</p>
                  </div>
                </li>
              ))}
            </ol>

            <section
              className="about-mission"
              aria-labelledby="about-mission-title"
            >
              <p className="eyebrow">
                <span className="eyebrow-rule" />
                Our mission
              </p>
              <h2 id="about-mission-title">
                Learn, build, and explore ideas that could serve.
              </h2>
              <p>
                We want to understand how clear digital services and thoughtful
                logistics might support access to essential products. Our current
                marketplace brings medicine browsing, product information, carts
                and order management together.
              </p>
              <p>
                This project gives us room to learn interface design,
                application engineering and responsible product thinking while
                exploring new technology for Bangladesh.
              </p>
            </section>

            <div className="about-links">
              <a
                className="about-github-link"
                href="https://github.com/AlimShahriar/aeromed"
                target="_blank"
                rel="noreferrer"
              >
                Explore our GitHub repository
              </a>
              <div className="about-signup-wrap">
                <p>Be part of the journey.</p>
                <Link className="about-signup" to="/register">
                  Sign Up
                </Link>
              </div>
            </div>
          </section>

          <figure
            className="about-drone-figure"
            aria-label="AeroMed drone concept"
          >
            <div className="about-drone-visual" aria-hidden="true">
              <div className="about-drone-composition">
                <img src="/images/drone-flight.webp" alt="" />
                {visionIdeas.map((idea, index) => (
                  <span
                    className={[
                      'about-propeller-marker',
                      index < activePropeller ? 'is-activated' : '',
                      index === activePropeller ? 'is-active' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    key={idea.title}
                    style={idea.position}
                  />
                ))}
              </div>
            </div>
            <figcaption>
              Four propellers, one vision. This is a concept, not an operating
              delivery service.
            </figcaption>
          </figure>
        </main>
      )}
      {contentVisible && <Footer />}
    </div>
  )
}

export default AboutPage
