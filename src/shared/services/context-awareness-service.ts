import { logger } from '../utils/logger';

export enum MeetingType {
  MEETING = 'meeting',
  INTERVIEW = 'interview',
  SALES = 'sales',
  TRAINING = 'training',
  BRAINSTORM = 'brainstorm',
  CASUAL = 'casual',
}

export enum Domain {
  TECHNICAL = 'technical',
  BUSINESS = 'business',
  LEGAL = 'legal',
  MEDICAL = 'medical',
  CREATIVE = 'creative',
  GENERAL = 'general',
}

export enum Formality {
  FORMAL = 'formal',
  PROFESSIONAL = 'professional',
  CASUAL = 'casual',
  CONVERSATIONAL = 'conversational',
}

export enum Urgency {
  HIGH = 'high',
  MEDIUM = 'medium',
  LOW = 'low',
}

export interface DetectedContext {
  meetingType: MeetingType;
  domain: Domain;
  formality: Formality;
  urgency: Urgency;
  confidence: number; // 0-1
}

export class ContextAwarenessService {
  /**
   * Detect meeting type from text content
   * @param text - The text to analyze
   * @returns Detected meeting type and confidence
   */
  detectMeetingType(text: string): { type: MeetingType; confidence: number } {
    const lowerText = text.toLowerCase();

    const keywords: Record<MeetingType, string[]> = {
      [MeetingType.MEETING]: ['meeting', 'standup', 'stand-up', 'sync'],
      [MeetingType.INTERVIEW]: ['interview', 'podcast', 'talk show'],
      [MeetingType.SALES]: ['pitch', 'demo', 'sale', 'selling'],
      [MeetingType.TRAINING]: ['training', 'workshop', 'lesson', 'teach'],
      [MeetingType.BRAINSTORM]: ['brainstorm', 'ideate', 'idea', 'creative'],
      [MeetingType.CASUAL]: [], // Default case
    };

    for (const [meetingType, words] of Object.entries(keywords)) {
      if (words.length === 0) continue;

      const matchCount = words.filter(word => lowerText.includes(word)).length;
      if (matchCount > 0) {
        return { type: meetingType as MeetingType, confidence: 0.9 };
      }
    }

    return { type: MeetingType.CASUAL, confidence: 0.5 };
  }

  /**
   * Detect domain from text content
   * @param text - The text to analyze
   * @returns Detected domain and confidence
   */
  detectDomain(text: string): { domain: Domain; confidence: number } {
    const lowerText = text.toLowerCase();

    const keywords: Record<Domain, string[]> = {
      [Domain.TECHNICAL]: ['code', 'bug', 'api', 'database', 'function', 'algorithm', 'javascript', 'typescript', 'python', 'java', 'database'],
      [Domain.BUSINESS]: ['revenue', 'strategy', 'market', 'business', 'sales', 'growth', 'revenue', 'customer'],
      [Domain.LEGAL]: ['contract', 'legal', 'compliance', 'law', 'agreement', 'legal'],
      [Domain.MEDICAL]: ['patient', 'diagnosis', 'treatment', 'medical', 'health', 'doctor'],
      [Domain.CREATIVE]: ['design', 'creative', 'art', 'content', 'style', 'visual'],
      [Domain.GENERAL]: [], // Default case
    };

    for (const [domain, words] of Object.entries(keywords)) {
      if (words.length === 0) continue;

      const matchCount = words.filter(word => lowerText.includes(word)).length;
      if (matchCount > 0) {
        return { domain: domain as Domain, confidence: 0.9 };
      }
    }

    return { domain: Domain.GENERAL, confidence: 0.5 };
  }

  /**
   * Detect formality level from text content
   * @param text - The text to analyze
   * @returns Detected formality level
   */
  detectFormality(text: string): Formality {
    const contractions = ["don't", "it's", "i'm", "i'll", "i've", "we're", "we've", "we'll", "can't", "won't", "didn't", "doesn't"];
    const professionalTerms = ['conference', 'presentation', 'report', 'analysis', 'documentation', 'implementation'];

    let score = 0.5; // Start with neutral

    // Count contractions (more = less formal)
    const contractionCount = contractions.filter(c => text.toLowerCase().includes(c)).length;
    score -= contractionCount * 0.1;

    // Exclamation marks = more casual
    const exclamationCount = (text.match(/!/g) || []).length;
    score -= exclamationCount * 0.05;

    // Sentence length (longer = more formal)
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const avgSentenceLength = sentences.length > 0
      ? sentences.reduce((acc, s) => acc + s.length, 0) / sentences.length
      : 0;
    if (avgSentenceLength > 100) {
      score += 0.15;
    } else if (avgSentenceLength > 60) {
      score += 0.1;
    }

    // Professional terms = more formal
    const professionalTermCount = professionalTerms.filter(t => text.toLowerCase().includes(t)).length;
    score += professionalTermCount * 0.05;

    // Normalize score between 0 and 1
    score = Math.max(0, Math.min(1, score));

    if (score > 0.7) return Formality.FORMAL;
    if (score > 0.5) return Formality.PROFESSIONAL;
    if (score > 0.15) return Formality.CASUAL;
    return Formality.CONVERSATIONAL;
  }

  /**
   * Detect urgency level from text content
   * @param text - The text to analyze
   * @returns Detected urgency level
   */
  detectUrgency(text: string): Urgency {
    const lowerText = text.toLowerCase();

    const highUrgencyKeywords = ['urgent', 'asap', 'immediately', 'now', 'emergency'];
    const mediumUrgencyKeywords = ['soon', 'today', 'this week', 'deadline'];

    if (highUrgencyKeywords.some(keyword => lowerText.includes(keyword))) {
      return Urgency.HIGH;
    }

    if (mediumUrgencyKeywords.some(keyword => lowerText.includes(keyword))) {
      return Urgency.MEDIUM;
    }

    return Urgency.LOW;
  }

  /**
   * Detect full context from text
   * @param text - The text to analyze
   * @returns Complete detected context
   */
  detectContext(text: string): DetectedContext {
    const meetingType = this.detectMeetingType(text);
    const domain = this.detectDomain(text);

    // Overall confidence is average of individual confidences
    const confidence = (meetingType.confidence + domain.confidence) / 2;

    const context: DetectedContext = {
      meetingType: meetingType.type,
      domain: domain.domain,
      formality: this.detectFormality(text),
      urgency: this.detectUrgency(text),
      confidence,
    };

    logger.debug('Context detected from text', { textLength: text.length, context });

    return context;
  }

  /**
   * Generate a system prompt based on detected context
   * @param context - The detected context
   * @param language - The language to respond in (default: 'English')
   * @returns System prompt for the AI
   */
  generateSystemPrompt(context: DetectedContext, language: string = 'English'): string {
    const meetingContext = context.meetingType !== MeetingType.CASUAL
      ? ` in ${['a', 'e', 'i', 'o', 'u'].includes(context.meetingType.charAt(0).toLowerCase()) ? 'an' : 'a'} ${context.meetingType} meeting`
      : '';

    const domainContext = context.domain !== Domain.GENERAL
      ? ` discussing ${context.domain} topics`
      : '';

    let formalityText = '';
    switch (context.formality) {
      case Formality.FORMAL:
        formalityText = 'formal and professional';
        break;
      case Formality.PROFESSIONAL:
        formalityText = 'professional but conversational';
        break;
      case Formality.CASUAL:
        formalityText = 'casual and friendly';
        break;
      case Formality.CONVERSATIONAL:
        formalityText = 'conversational';
        break;
    }

    const urgencyNote = context.urgency === Urgency.HIGH
      ? ' This is urgent, so prioritize speed over detail.'
      : context.urgency === Urgency.MEDIUM
      ? ' Respond in a timely manner.'
      : '';

    const prompt = `You are a helpful AI assistant${meetingContext}${domainContext}.
Keep your tone ${formalityText}.${urgencyNote}
Provide clear, concise responses.
Respond in ${language}.`;

    logger.debug('Generated system prompt', { promptLength: prompt.length });

    return prompt;
  }
}

export const contextAwarenessService = new ContextAwarenessService();