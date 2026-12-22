import type { Dispatch, ReactNode, SetStateAction } from 'react'
import { AccomplishmentsSection } from '../../components/sections/Accomplishments'
import { ActivitiesSection } from '../../components/sections/Activities'
import { BasicsSection } from '../../components/sections/Basics'
import { CertificationsSection } from '../../components/sections/Certifications'
import { EducationSection } from '../../components/sections/Education'
import { ExperienceSection } from '../../components/sections/Experience'
import { ProjectsSection } from '../../components/sections/Projects'
import { PublicationsSection } from '../../components/sections/Publications'
import { SkillsSection } from '../../components/sections/Skills'
import { SummarySection } from '../../components/sections/Summary'
import { VolunteeringSection } from '../../components/sections/Volunteering'
import { getOrderedSectionIds, isSectionVisible } from '../../lib/contentChecks'
import type { Resume, ResumeSectionKey } from '../../types/resume'
import type { SectionId } from './sections'

interface SectionFormsProps {
  resume: Resume
  setResume: Dispatch<SetStateAction<Resume>>
  activeSection: SectionId
}

/** The form: basics, then every visible section in the order it has on the CV. */
export function SectionForms({ resume, setResume, activeSection }: SectionFormsProps) {
  const patch = (changes: Partial<Resume>) => setResume((previous) => ({ ...previous, ...changes }))

  const forms: Record<ResumeSectionKey, ReactNode> = {
    summary: <SummarySection summary={resume.basics.summary} onChange={(summary) => patch({ basics: { ...resume.basics, summary } })} />,
    education: <EducationSection education={resume.education} onChange={(education) => patch({ education })} />,
    experience: <ExperienceSection experience={resume.experience} onChange={(experience) => patch({ experience })} />,
    projects: <ProjectsSection projects={resume.projects} onChange={(projects) => patch({ projects })} />,
    skills: <SkillsSection skills={resume.skills} onChange={(skills) => patch({ skills })} />,
    certifications: <CertificationsSection certifications={resume.certifications} onChange={(certifications) => patch({ certifications })} />,
    accomplishments: <AccomplishmentsSection accomplishments={resume.accomplishments} onChange={(accomplishments) => patch({ accomplishments })} />,
    activities: <ActivitiesSection activities={resume.activities} onChange={(activities) => patch({ activities })} />,
    volunteering: <VolunteeringSection volunteering={resume.volunteering} onChange={(volunteering) => patch({ volunteering })} />,
    publications: <PublicationsSection publications={resume.publications} onChange={(publications) => patch({ publications })} />,
  }

  const shell = (id: SectionId, form: ReactNode) => (
    <div key={id} id={`section-${id}`} tabIndex={-1} className={`section-shell ${activeSection === id ? 'is-active' : ''}`}>
      {form}
    </div>
  )

  return (
    <>
      {shell('basics', (
        <BasicsSection
          basics={resume.basics}
          linkDisplay={resume.meta.documentOptions.linkDisplay}
          onLinkDisplayChange={(linkDisplay) => patch({
            meta: { ...resume.meta, documentOptions: { ...resume.meta.documentOptions, linkDisplay } },
          })}
          onChange={(basics) => patch({ basics })}
        />
      ))}
      {getOrderedSectionIds(resume).filter((id) => isSectionVisible(resume, id)).map((id) => shell(id, forms[id]))}
    </>
  )
}
