import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 28 } },
}

const TECH_STACK = [
  { name: 'Spring Boot 3.3', desc: 'Backend framework', emoji: '🍃' },
  { name: 'Java 21', desc: 'Language runtime', emoji: '☕' },
  { name: 'PostgreSQL 15', desc: 'Primary database', emoji: '🐘' },
  { name: 'Redis 7', desc: 'Caching & sessions', emoji: '⚡' },
  { name: 'MinIO', desc: 'Object storage (S3-compatible)', emoji: '🗄️' },
  { name: 'React 18', desc: 'UI library', emoji: '⚛️' },
  { name: 'TypeScript', desc: 'Type-safe JavaScript', emoji: '🔷' },
  { name: 'Tailwind CSS', desc: 'Utility-first styling', emoji: '🎨' },
  { name: 'Google OAuth2', desc: 'Authentication', emoji: '🔐' },
] as const

const TEAM = [
  {
    name: 'Dr. Elena Vasquez',
    title: 'Head Librarian',
    bio: 'Passionate about ancient manuscripts and making rare texts accessible to everyone.',
    colors: ['#6366f1', '#818cf8'],
    initials: 'EV',
  },
  {
    name: 'Marcus Okafor',
    title: 'Digital Collections',
    bio: 'Specializes in African literature and building bridges between print and digital worlds.',
    colors: ['#f59e0b', '#fbbf24'],
    initials: 'MO',
  },
  {
    name: 'Priya Sundaram',
    title: 'Community Outreach',
    bio: 'Poetry enthusiast who believes every community deserves a world-class library.',
    colors: ['#ec4899', '#f472b6'],
    initials: 'PS',
  },
] as const

const TIMELINE = [
  { year: '2019', event: 'Founded in a university basement with 200 donated books and a dream.' },
  { year: '2020', event: 'First 1,000 books catalogued. Community reading circles launched.' },
  { year: '2021', event: 'Digital borrowing launched — borrow from anywhere, return anytime.' },
  { year: '2022', event: 'Community reading lists feature shipped. 10,000 active members.' },
  { year: '2023', event: 'Mobile app beta released. Partnerships with 12 local schools.' },
  { year: '2024', event: 'Folio v2 — rebuilt from the ground up with modern architecture.' },
] as const

const useInView = (options?: IntersectionObserverInit) => {
  const ref = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          observer.unobserve(el)
        }
      },
      { threshold: 0.15, ...options },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [options])

  return { ref, inView }
}

const TimelineItem = ({
  year,
  event,
  index,
}: {
  year: string
  event: string
  index: number
}): JSX.Element => {
  const { ref, inView } = useInView()
  const isLeft = index % 2 === 0

  return (
    <div ref={ref} className="relative flex md:justify-center">
      {/* Connector dot */}
      <div className="absolute left-4 top-2 z-10 h-4 w-4 rounded-full border-4 border-indigo-500 bg-white md:left-1/2 md:-translate-x-1/2 dark:bg-gray-950" />

      <motion.div
        initial={{ opacity: 0, x: isLeft ? -40 : 40 }}
        animate={inView ? { opacity: 1, x: 0 } : {}}
        transition={{ type: 'spring', stiffness: 200, damping: 26, delay: 0.1 }}
        className={`ml-10 w-full md:ml-0 md:w-5/12 ${isLeft ? 'md:mr-auto md:pr-8 md:text-right' : 'md:ml-auto md:pl-8'}`}
      >
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950">
          <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
            {year}
          </span>
          <p className="mt-1 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
            {event}
          </p>
        </div>
      </motion.div>
    </div>
  )
}

export const About = (): JSX.Element => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="-mx-4 -mt-4 sm:-mx-6 sm:-mt-6"
    >
      {/* ─── Hero ─── */}
      <section className="relative overflow-hidden bg-[#0f172a] px-4 py-16 text-center sm:px-6 sm:py-24">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '32px 32px' }} />
        <motion.h1
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="relative font-serif text-4xl font-bold text-white sm:text-5xl"
        >
          About Folio
        </motion.h1>
        <motion.p
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          transition={{ delay: 0.1 }}
          className="relative mx-auto mt-4 max-w-xl text-lg text-gray-300"
        >
          A modern library platform built for readers, by readers.
        </motion.p>
      </section>

      {/* ─── Mission ─── */}
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <h2 className="mb-6 text-2xl font-bold text-gray-900 dark:text-gray-100">
          Our Mission
        </h2>
        <div className="space-y-4 text-base leading-relaxed text-gray-700 dark:text-gray-300">
          <p>
            Folio exists to democratize access to knowledge. We believe that every person —
            regardless of geography, income, or background — deserves a well-curated library
            at their fingertips. Not just a catalog of titles, but a living ecosystem where
            readers discover, borrow, discuss, and grow together.
          </p>
          <p>
            We built Folio because traditional library systems were stuck in the past.
            Clunky interfaces, opaque waitlists, and zero community features. We asked:
            what if a library felt as intuitive as your favorite app, but carried the depth
            and permanence of a great institution?
          </p>
          <p>
            That question became Folio — an open platform where librarians curate with
            precision, members engage with purpose, and every book finds the reader who
            needs it most.
          </p>
        </div>
      </section>

      {/* ─── Tech Stack ─── */}
      <section className="bg-gray-50 px-4 py-12 dark:bg-gray-900/50 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="mb-8 text-2xl font-bold text-gray-900 dark:text-gray-100">
            Built With
          </h2>
          <motion.div
            className="grid grid-cols-2 gap-3 sm:grid-cols-3"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-50px' }}
            variants={{ visible: { transition: { staggerChildren: 0.05 } } }}
          >
            {TECH_STACK.map((tech) => (
              <motion.div
                key={tech.name}
                variants={fadeUp}
                className="rounded-xl border border-gray-200 bg-white p-4 text-left shadow-sm transition hover:shadow-md dark:border-gray-800 dark:bg-gray-950"
              >
                <span className="text-2xl">{tech.emoji}</span>
                <p className="mt-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {tech.name}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{tech.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─── Team ─── */}
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <h2 className="mb-8 text-center text-2xl font-bold text-gray-900 dark:text-gray-100">
          Meet the Team
        </h2>
        <div className="grid gap-6 sm:grid-cols-3">
          {TEAM.map((member) => (
            <motion.div
              key={member.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ type: 'spring', stiffness: 260, damping: 26 }}
              className="rounded-xl border border-gray-200 bg-white p-5 text-center shadow-sm dark:border-gray-800 dark:bg-gray-950"
            >
              <svg viewBox="0 0 80 80" className="mx-auto h-20 w-20" aria-hidden="true">
                <circle cx="40" cy="40" r="38" fill={member.colors[0]} />
                <circle cx="40" cy="40" r="28" fill={member.colors[1]} opacity="0.4" />
                <text
                  x="40"
                  y="40"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="white"
                  fontSize="22"
                  fontWeight="bold"
                  fontFamily="system-ui, sans-serif"
                >
                  {member.initials}
                </text>
              </svg>
              <h3 className="mt-3 text-base font-semibold text-gray-900 dark:text-gray-100">
                {member.name}
              </h3>
              <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
                {member.title}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-gray-500 dark:text-gray-400">
                {member.bio}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ─── Timeline ─── */}
      <section className="bg-gray-50 px-4 py-12 dark:bg-gray-900/50 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-10 text-center text-2xl font-bold text-gray-900 dark:text-gray-100">
            The Folio Story
          </h2>
          <div className="relative space-y-8">
            {/* Vertical line */}
            <div className="absolute bottom-0 left-6 top-0 w-0.5 bg-indigo-200 md:left-1/2 md:-translate-x-1/2 dark:bg-indigo-800" />
            {TIMELINE.map((item, i) => (
              <TimelineItem key={item.year} year={item.year} event={item.event} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ─── Contact ─── */}
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <h2 className="mb-6 text-2xl font-bold text-gray-900 dark:text-gray-100">
          Visit Us
        </h2>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-4 text-sm text-gray-700 dark:text-gray-300">
            <div>
              <p className="font-semibold text-gray-900 dark:text-gray-100">Address</p>
              <p>42 Library Lane, Suite 200</p>
              <p>Cambridge, MA 02138</p>
            </div>
            <div>
              <p className="font-semibold text-gray-900 dark:text-gray-100">Contact</p>
              <p>hello@foliolibrary.org</p>
              <p>(617) 555-0142</p>
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              Opening Hours
            </p>
            <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-800">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {[
                    { days: 'Monday – Friday', hours: '8:00 AM – 8:00 PM' },
                    { days: 'Saturday – Sunday', hours: '10:00 AM – 6:00 PM' },
                  ].map((row) => (
                    <tr key={row.days}>
                      <td className="px-3 py-2 font-medium text-gray-700 dark:text-gray-300">
                        {row.days}
                      </td>
                      <td className="px-3 py-2 text-right text-gray-500 dark:text-gray-400">
                        {row.hours}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </motion.div>
  )
}
