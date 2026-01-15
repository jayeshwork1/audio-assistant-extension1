import { ResponseStyle } from '../types/response-styles';

export interface StyledResponse {
  original: string;
  styled: string;
  style: ResponseStyle;
  metadata: {
    wordCount: number;
    characterCount: number;
    readingTime: number; // seconds
  };
}

/**
 * Service to transform AI responses based on selected response style
 */
export class ResponseStyleService {
  /**
   * Transform AI responses based on selected response style
   * @param text The original text to transform
   * @param style The style to apply
   * @returns StyledResponse object
   */
  public applyStyle(text: string, style: ResponseStyle): StyledResponse {
    let styled = text;

    switch (style) {
      case ResponseStyle.FORMAL:
        styled = this.applyFormalStyle(text);
        break;
      case ResponseStyle.CASUAL:
        styled = this.applyCasualStyle(text);
        break;
      case ResponseStyle.TECHNICAL:
        styled = this.applyTechnicalStyle(text);
        break;
      case ResponseStyle.ELI5:
        styled = this.applyELI5Style(text);
        break;
      case ResponseStyle.FUNNY:
        styled = this.applyFunnyStyle(text);
        break;
      case ResponseStyle.BULLET_POINTS:
        styled = this.applyBulletPointsStyle(text);
        break;
      default:
        styled = text;
    }

    return {
      original: text,
      styled,
      style,
      metadata: this.calculateMetadata(styled),
    };
  }

  /**
   * Get human-readable description for a style
   * @param style The response style
   * @returns Description string
   */
  public getStyleDescription(style: ResponseStyle): string {
    switch (style) {
      case ResponseStyle.FORMAL:
        return 'Professional tone without contractions and casual language.';
      case ResponseStyle.CASUAL:
        return 'Conversational tone with common contractions and casual phrases.';
      case ResponseStyle.TECHNICAL:
        return 'Detailed explanation using precise technical terminology.';
      case ResponseStyle.ELI5:
        return 'Simple words and analogies for easy understanding.';
      case ResponseStyle.FUNNY:
        return 'Informative response with light humor and playful language.';
      case ResponseStyle.BULLET_POINTS:
        return 'Information broken down into concise, easy-to-read points.';
      default:
        return '';
    }
  }

  /**
   * Validate if a style string is a valid ResponseStyle
   * @param style Style string to validate
   * @returns boolean
   */
  public validateStyle(style: string): boolean {
    return Object.values(ResponseStyle).includes(style as ResponseStyle);
  }

  private applyFormalStyle(text: string): string {
    let result = text;

    // Remove contractions
    const contractions: Record<string, string> = {
      "don't": "do not",
      "it's": "it is",
      "can't": "cannot",
      "won't": "will not",
      "isn't": "is not",
      "aren't": "are not",
      "wasn't": "was not",
      "weren't": "were not",
      "hasn't": "has not",
      "haven't": "have not",
      "hadn't": "had not",
      "doesn't": "does not",
      "didn't": "did not",
      "shouldn't": "should not",
      "wouldn't": "would not",
      "couldn't": "could not",
      "i'm": "I am",
      "you're": "you are",
      "we're": "we are",
      "they're": "they are",
    };

    for (const [contraction, replacement] of Object.entries(contractions)) {
      const regex = new RegExp(`\\b${contraction}\\b`, 'gi');
      result = result.replace(regex, replacement);
    }

    // Remove exclamation marks, replace with periods
    result = result.replace(/!/g, '.');

    // Remove casual language
    const casualLanguage = ['basically', 'you know', 'like'];
    for (const word of casualLanguage) {
      const regex = new RegExp(`\\b${word}\\b,?\\s?`, 'gi');
      result = result.replace(regex, '');
    }

    // Capitalize first letter of sentences
    result = result.replace(/(^|[.!?]\s+)([a-z])/g, (m, p1, p2) => p1 + p2.toUpperCase());

    return result.trim();
  }

  private applyCasualStyle(text: string): string {
    let result = text;

    // Add casual phrases if not present
    if (!result.toLowerCase().includes('basically') && !result.toLowerCase().includes('you know')) {
      result = `Basically, ${result}`;
    }

    // Example transformation: ensure it sounds conversational
    if (!result.includes('!')) {
      result = result.replace(/\.$/, '!');
    }

    return result.trim();
  }

  private applyTechnicalStyle(text: string): string {
    // Technical style mostly depends on the content from AI
    // We'll just ensure it's trimmed
    return text.trim();
  }

  private applyELI5Style(text: string): string {
    let result = text;
    // Simple replacements for demonstration
    const simplifications: Record<string, string> = {
      'authentication': 'proving who you are',
      'mechanism': 'way',
      'verify': 'check',
      'identity': 'who you are',
    };

    for (const [complex, simple] of Object.entries(simplifications)) {
      const regex = new RegExp(`\\b${complex}\\b`, 'gi');
      result = result.replace(regex, simple);
    }

    return result.trim();
  }

  private applyFunnyStyle(text: string): string {
    // Add a playful touch
    if (!text.includes('!')) {
      return `${text.trim()} (Trust me, I'm an AI!)`;
    }
    return text.trim();
  }

  private applyBulletPointsStyle(text: string): string {
    const lines = text.split(/[.!?]+/).filter(line => line.trim().length > 0);
    if (lines.length === 0) return text;

    const summary = 'Summary:';
    const bullets = lines.map(line => `• ${line.trim()}`).join('\n');
    return `${summary}\n${bullets}`;
  }

  private calculateMetadata(text: string) {
    const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
    const characterCount = text.length;
    // Average reading speed: 200 wpm = 3.33 words per second
    const readingTime = Math.ceil(wordCount / 3.33);

    return {
      wordCount,
      characterCount,
      readingTime,
    };
  }
}

export const responseStyleService = new ResponseStyleService();
