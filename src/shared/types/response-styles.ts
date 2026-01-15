/**
 * Response style options for AI generation
 */
export enum ResponseStyle {
  FORMAL = 'formal',
  CASUAL = 'casual',
  TECHNICAL = 'technical',
  ELI5 = 'eli5',
  FUNNY = 'funny',
  BULLET_POINTS = 'bullet_points',
}

/**
 * Meeting type classifications
 */
export enum MeetingType {
  MEETING = 'meeting',
  INTERVIEW = 'interview',
  SALES = 'sales',
  TRAINING = 'training',
  BRAINSTORM = 'brainstorm',
  CASUAL = 'casual',
}

/**
 * Domain classifications for conversation context
 */
export enum Domain {
  TECHNICAL = 'technical',
  BUSINESS = 'business',
  LEGAL = 'legal',
  MEDICAL = 'medical',
  CREATIVE = 'creative',
  GENERAL = 'general',
}

/**
 * Urgency levels for conversation context
 */
export enum Urgency {
  HIGH = 'high',
  MEDIUM = 'medium',
  LOW = 'low',
}

/**
 * Formality levels for conversation context
 */
export enum Formality {
  FORMAL = 'formal',
  PROFESSIONAL = 'professional',
  CASUAL = 'casual',
  CONVERSATIONAL = 'conversational',
}