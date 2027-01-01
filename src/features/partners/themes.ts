export const themes = [
  ['poster', 'Poster', 'Concerts & DJs', '#15161a', '#ff885c', 'grid'],
  ['spotlight', 'Spotlight', 'Headliners', '#101a2c', '#ffe681', 'feature'],
  ['journal', 'Journal', 'Arts & culture', '#f7f5ef', '#ffbca6', 'grid'],
  ['festival', 'Festival', 'Outdoor festivals', '#372055', '#ffacdd', 'grid'],
  ['agenda', 'Agenda', 'Busy calendars', '#f5f7f9', '#8ac7fb', 'list'],
  ['gallery', 'Gallery', 'Exhibitions', '#fff', '#dedad2', 'split'],
  ['stadium', 'Stadium', 'Sport & races', '#092c29', '#a9f75b', 'list'],
  ['boutique', 'Boutique', 'Gala nights', '#f6eeeb', '#77394c', 'split'],
  ['playbill', 'Playbill', 'Theatre & film', '#421b23', '#ffd898', 'list'],
  ['coast', 'Coast', 'Travel & retreats', '#eff8f9', '#52d6c9', 'feature'],
  ['midnight', 'Midnight', 'Clubs & nightlife', '#130f28', '#b79aff', 'split'],
  ['studio', 'Studio', 'Talks & workshops', '#f7f7f3', '#3151ed', 'grid'],
] as const;
export type Theme = (typeof themes)[number][0];
export const blocks = ['hero', 'events', 'faq', 'contact'] as const;
export type Block = (typeof blocks)[number];
export const blockNames: Record<Block, string> = {
  hero: 'Cover & introduction',
  events: 'Event listings',
  faq: 'Common questions',
  contact: 'Contact & social links',
};

export function themeSettings([
  template,
  ,
  ,
  ,
  accent,
]: (typeof themes)[number]) {
  return {
    template,
    accent,
    font: 'theme',
    background: 'theme',
    layout: 'theme',
    corners: 'theme',
  } as const;
}
