import { describe, expect, it } from 'vitest'
import { describeIssue, fieldForIssue } from './issueText'

describe('issue text for the form', () => {
  it.each([
    ['basics.name is required', 'Name is required', 'name'],
    ['basics requires an email address or phone number', 'Add an email address or phone number', 'email'],
    ['basics.links[0].url must be a complete http:// or https:// URL', 'Link 1 URL must be a complete http:// or https:// URL', 'link-0-url'],
    ['education[1].degree will appear empty', 'Education 2 degree will appear empty', 'education-1-degree'],
    ['experience[0].bullets[2] is longer than 180 characters', 'Experience 1, bullet 3 is longer than 180 characters', 'experience-0-bullet-2'],
    ['experience[0].startDate: "x" is not a date', 'Experience 1 start: "x" is not a date', 'experience-0-start'],
    ['projects[0] has more than 3 bullets', 'Project 1 has more than 3 bullets', null],
    ['Add at least 3 distinct skills', 'Add at least 3 distinct skills', null],
  ])('%s', (issue, text, field) => {
    expect(describeIssue(issue)).toBe(text)
    expect(fieldForIssue(issue)).toBe(field)
  })
})
