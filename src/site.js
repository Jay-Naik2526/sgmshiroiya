// Navigation mirrors the original site so every page has a home. Slugs match src/pages.json.
export const NAV_TREE = [
  { label: 'About us', to: '/page/about', items: [
    ['about', 'About the school'], ['our_motto', 'Our motto'], ['our_vision', 'Our vision'], ['our_mission', 'Our mission'],
    ['from_the_principal-desk', 'From the principal’s desk'], ['message_by_chairman', 'Message by the chairman'],
    ['fast_facts', 'Fast facts'], ['the_school', 'Mandatory public disclosure'],
  ] },
  { label: 'Admissions', to: '/page/admission_policy', items: [
    ['admission_policy', 'Admission policy'], ['key_admission_dates', 'Key dates'], ['admission_process', 'Admission process'],
    ['eligibility_criteria', 'Eligibility criteria'],
    ['admission_status', 'Admission status'], ['fee_structure', 'Fee structure'], ['fee_policy', 'Fee policy'], ['admission_inquiry', 'Admission inquiry'],
    ['primary_school', 'Primary school'], ['middle_school', 'Middle school'], ['secondary_school', 'Secondary school'],
    ['sr_secondary_school', 'Senior secondary school'], ['our_faculties', 'Our faculties'], ['student_counseling', 'Student counselling'], ['vacancy_status', 'Vacancies'],
  ] },
  { label: 'Life at SGM', to: '/page/creativity', items: [
    ['creativity', 'Creativity'], ['fairs_exihibitions', 'Fairs and exhibitions'], ['sports_games', 'Sports and games'],
    ['core_activities', 'Core activities'], ['visits_outgoings', 'Visits and outings'], ['events_celebrations', 'Events and celebrations'], ['dress_code', 'Dress code'],
  ] },
  { label: 'Campus', to: '/page/schoolcampus', items: [
    ['schoolcampus', 'Campus overview'], ['classrooms', 'Classrooms'], ['laboratories', 'Laboratories'], ['library', 'Library'],
    ['sports', 'Sports'], ['club', 'Clubs'],
  ] },
  { label: 'Galleries', to: '/page/events_gallery', items: [
    ['events_gallery', 'Events gallery'], ['videos', 'Videos'], ['awards_gallery', 'Awards gallery'], ['aluna_gallery', 'Aluna festival'], ['sports_gallery', 'Sports gallery'], ['science_gallery', 'Science gallery'], ['teachers_gallery', 'Teachers gallery'], ['installation_gallery', 'Installation gallery'], ['news_of_month', 'News of the month'], ['whats_new', 'What’s new'],
  ] },
  { label: 'CBSE events', to: '/page/holidays', items: [['holidays', 'FIT India movement'], ['water', 'Water conservation']] },
]
export const TOP_LINKS = [{ label: 'Contact', to: '/page/contact_us' }]

// which group a slug sits in (for breadcrumbs and the side list)
export const GROUP_OF = {}
NAV_TREE.forEach((g) => g.items.forEach(([s]) => (GROUP_OF[s] = g)))
GROUP_OF.contact_us = { label: 'Contact', to: '/page/contact_us', items: [['contact_us', 'Contact us']] }
GROUP_OF.transportation = GROUP_OF.schoolcampus

// pages that keep the old site's file links
export const ORIGINAL = 'https://sgmshiroiya.org'
export const BANNERS = {
  'About us': '/img/School1.JPG', Admissions: '/img/School2.JPG', 'Life at SGM': '/img/gs3.JPG',
  Campus: '/rooms/playground.webp', Galleries: '/img/home-events.jpg', 'CBSE events': '/img/gs1.JPG', Contact: '/img/School4.JPG',
}
