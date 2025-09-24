import { Link, Route, Routes, Navigate } from 'react-router-dom'
import { useState } from 'react'
import Landing from './components/Landing'
import Footer from './components/Footer'
import JobsBoard from './features/jobs/JobsBoard'
import CandidatesPage from './features/candidates/CandidatesPage'
import CandidateProfile from './features/candidates/CandidateProfile'
import AssessmentsPage from './features/assessments/AssessmentsPage'

export default function App() {
  const [open, setOpen] = useState(false)
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col">
      <nav className="sticky top-0 z-10 bg-white shadow-sm">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center">
          <div className="flex items-center gap-4 flex-1">
            <Link to="/" className="font-bold text-blue-600" onClick={() => setOpen(false)}>TalentFlow</Link>
            <button className="md:hidden ml-auto p-2 rounded border text-sm" onClick={() => setOpen(o => !o)} aria-label="Toggle menu">☰</button>
            <div className="hidden md:flex gap-4">
              <Link className="hover:underline" to="/jobs">Jobs</Link>
              <Link className="hover:underline" to="/candidates">Candidates</Link>
              <Link className="hover:underline" to="/assessments">Assessments</Link>
            </div>
          </div>
        </div>
        {open && (
          <div className="md:hidden border-t px-4 pb-4 flex flex-col gap-2">
            <Link to="/jobs" onClick={() => setOpen(false)} className="pt-3">Jobs</Link>
            <Link to="/candidates" onClick={() => setOpen(false)}>Candidates</Link>
            <Link to="/assessments" onClick={() => setOpen(false)}>Assessments</Link>
          </div>
        )}
      </nav>
      <main className="mx-auto max-w-6xl px-4 py-6 flex-1 w-full">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/jobs/*" element={<JobsBoard />} />
          <Route path="/candidates" element={<CandidatesPage />} />
          <Route path="/candidates/:id" element={<CandidateProfile />} />
          <Route path="/assessments/*" element={<AssessmentsPage />} />
          <Route path="*" element={<div>Not Found</div>} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}
