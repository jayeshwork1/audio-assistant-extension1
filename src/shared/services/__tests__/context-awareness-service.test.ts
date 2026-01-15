import {
  contextAwarenessService,
  MeetingType,
  Domain,
  Formality,
  Urgency,
} from '../context-awareness-service';

describe('ContextAwarenessService', () => {
  describe('detectMeetingType', () => {
    const testCases = [
      {
        text: 'Let\'s have a standup meeting tomorrow',
        expected: MeetingType.MEETING,
        confidence: 0.9,
      },
      {
        text: 'We should schedule a sync',
        expected: MeetingType.MEETING,
        confidence: 0.9,
      },
      {
        text: 'The stand-up meeting is at 9 AM',
        expected: MeetingType.MEETING,
        confidence: 0.9,
      },
      {
        text: 'We have an interview scheduled',
        expected: MeetingType.INTERVIEW,
        confidence: 0.9,
      },
      {
        text: 'Let\'s record a podcast episode',
        expected: MeetingType.INTERVIEW,
        confidence: 0.9,
      },
      {
        text: 'We need to prepare a sales pitch',
        expected: MeetingType.SALES,
        confidence: 0.9,
      },
      {
        text: 'The demo is scheduled for next week',
        expected: MeetingType.SALES,
        confidence: 0.9,
      },
      {
        text: 'Let\'s have a training workshop',
        expected: MeetingType.TRAINING,
        confidence: 0.9,
      },
      {
        text: 'The lesson will cover today\'s topic',
        expected: MeetingType.TRAINING,
        confidence: 0.9,
      },
      {
        text: 'Let\'s brainstorm some ideas',
        expected: MeetingType.BRAINSTORM,
        confidence: 0.9,
      },
      {
        text: 'We need to ideate on this project',
        expected: MeetingType.BRAINSTORM,
        confidence: 0.9,
      },
      {
        text: 'Just talking casually about things',
        expected: MeetingType.CASUAL,
        confidence: 0.5,
      },
    ];

    testCases.forEach(({ text, expected, confidence }) => {
      it(`should detect ${expected} from "${text.substring(0, 30)}${text.length > 30 ? '...' : ''}"`, () => {
        const result = contextAwarenessService.detectMeetingType(text);
        expect(result.type).toBe(expected);
        expect(result.confidence).toBe(confidence);
      });
    });

    it('should be case-insensitive for keywords', () => {
      const result = contextAwarenessService.detectMeetingType('We should have a STANDUP Meeting');
      expect(result.type).toBe(MeetingType.MEETING);
      expect(result.confidence).toBe(0.9);
    });
  });

  describe('detectDomain', () => {
    const testCases = [
      {
        text: 'We need to fix this bug in the code',
        expected: Domain.TECHNICAL,
        confidence: 0.9,
      },
      {
        text: 'The API requires authentication',
        expected: Domain.TECHNICAL,
        confidence: 0.9,
      },
      {
        text: 'This JavaScript function needs optimization',
        expected: Domain.TECHNICAL,
        confidence: 0.9,
      },
      {
        text: 'Our revenue strategy needs adjustment',
        expected: Domain.BUSINESS,
        confidence: 0.9,
      },
      {
        text: 'The market analysis shows growth',
        expected: Domain.BUSINESS,
        confidence: 0.9,
      },
      {
        text: 'We need to review the legal contract',
        expected: Domain.LEGAL,
        confidence: 0.9,
      },
      {
        text: 'Compliance with regulations is required',
        expected: Domain.LEGAL,
        confidence: 0.9,
      },
      {
        text: 'The patient needs immediate diagnosis',
        expected: Domain.MEDICAL,
        confidence: 0.9,
      },
      {
        text: 'Medical treatment options were discussed',
        expected: Domain.MEDICAL,
        confidence: 0.9,
      },
      {
        text: 'The design needs more visual appeal',
        expected: Domain.CREATIVE,
        confidence: 0.9,
      },
      {
        text: 'Content creation requires creative thinking',
        expected: Domain.CREATIVE,
        confidence: 0.9,
      },
      {
        text: 'Regular conversation about random things',
        expected: Domain.GENERAL,
        confidence: 0.5,
      },
    ];

    testCases.forEach(({ text, expected, confidence }) => {
      it(`should detect ${expected} from "${text.substring(0, 30)}${text.length > 30 ? '...' : ''}"`, () => {
        const result = contextAwarenessService.detectDomain(text);
        expect(result.domain).toBe(expected);
        expect(result.confidence).toBe(confidence);
      });
    });

    it('should be case-insensitive for keywords', () => {
      const result = contextAwarenessService.detectDomain('We need to optimize the CODE');
      expect(result.domain).toBe(Domain.TECHNICAL);
      expect(result.confidence).toBe(0.9);
    });
  });

  describe('detectFormality', () => {
    it('should detect CONVERSATIONAL when many contractions present', () => {
      const text = "I don't think it's a good idea. We can't do that, we're not ready.";
      const result = contextAwarenessService.detectFormality(text);
      expect(result).toBe(Formality.CONVERSATIONAL);
    });

    it('should detect CASUAL with some contractions and exclamation marks', () => {
      const text = "It's great! We don't need to worry!";
      const result = contextAwarenessService.detectFormality(text);
      expect(result).toBe(Formality.CASUAL);
    });

    it('should detect PROFESSIONAL with balanced style', () => {
      const text = "We need to proceed with the implementation. All systems are operational.";
      const result = contextAwarenessService.detectFormality(text);
      expect(result).toBe(Formality.PROFESSIONAL);
    });

    it('should detect FORMAL with long sentences and professional terms', () => {
      const text = "The comprehensive analysis of the implementation demonstrates that the system architecture requires significant modification to accommodate the proposed changes effectively.";
      const result = contextAwarenessService.detectFormality(text);
      expect(result).toBe(Formality.FORMAL);
    });
  });

  describe('detectUrgency', () => {
    const testCases = [
      {
        text: 'This is urgent and needs to be done immediately',
        expected: Urgency.HIGH,
      },
      {
        text: 'We need this ASAP',
        expected: Urgency.HIGH,
      },
      {
        text: 'Emergency situation requires attention',
        expected: Urgency.HIGH,
      },
      {
        text: 'Do this now',
        expected: Urgency.HIGH,
      },
      {
        text: 'This needs to be done soon',
        expected: Urgency.MEDIUM,
      },
      {
        text: 'The deadline is this week',
        expected: Urgency.MEDIUM,
      },
      {
        text: 'Today\'s tasks need completion',
        expected: Urgency.MEDIUM,
      },
      {
        text: 'We can handle this whenever convenient',
        expected: Urgency.LOW,
      },
      {
        text: 'No rush on this task',
        expected: Urgency.LOW,
      },
      {
        text: 'Regular conversation without urgency markers',
        expected: Urgency.LOW,
      },
    ];

    testCases.forEach(({ text, expected }) => {
      it(`should detect ${expected} urgency from "${text.substring(0, 30)}${text.length > 30 ? '...' : ''}"`, () => {
        const result = contextAwarenessService.detectUrgency(text);
        expect(result).toBe(expected);
      });
    });
  });

  describe('detectContext', () => {
    it('should detect complete context with all components', () => {
      const text = 'We need to fix this code bug urgently before the meeting';
      const result = contextAwarenessService.detectContext(text);

      expect(result.meetingType).toBe(MeetingType.MEETING);
      expect(result.domain).toBe(Domain.TECHNICAL);
      expect(result.urgency).toBe(Urgency.HIGH);
      expect(result.confidence).toBeGreaterThan(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    });

    it('should handle casual conversation context', () => {
      const text = 'Just talking about random things';
      const result = contextAwarenessService.detectContext(text);

      expect(result.meetingType).toBe(MeetingType.CASUAL);
      expect(result.domain).toBe(Domain.GENERAL);
      expect(result.urgency).toBe(Urgency.LOW);
    });
  });

  describe('generateSystemPrompt', () => {
    it('should generate prompt for formal technical meeting', () => {
      const context = {
        meetingType: MeetingType.MEETING,
        domain: Domain.TECHNICAL,
        formality: Formality.FORMAL,
        urgency: Urgency.LOW,
        confidence: 0.9,
      };

      const prompt = contextAwarenessService.generateSystemPrompt(context, 'English');

      expect(prompt).toContain('You are a helpful AI assistant');
      expect(prompt).toContain('in a meeting');
      expect(prompt).toContain('discussing technical');
      expect(prompt).toContain('Keep your tone formal');
      expect(prompt).toContain('Respond in English');
    });

    it('should generate prompt for casual interview with urgency', () => {
      const context = {
        meetingType: MeetingType.INTERVIEW,
        domain: Domain.BUSINESS,
        formality: Formality.PROFESSIONAL,
        urgency: Urgency.HIGH,
        confidence: 0.9,
      };

      const prompt = contextAwarenessService.generateSystemPrompt(context, 'English');

      expect(prompt).toContain('in an interview');
      expect(prompt).toContain('This is urgent');
      expect(prompt).toContain('prioritize speed over detail');
    });

    it('should generate prompt for casual conversation without extra context', () => {
      const context = {
        meetingType: MeetingType.CASUAL,
        domain: Domain.GENERAL,
        formality: Formality.CONVERSATIONAL,
        urgency: Urgency.LOW,
        confidence: 0.5,
      };

      const prompt = contextAwarenessService.generateSystemPrompt(context, 'Spanish');

      expect(prompt).not.toContain('in a casual');
      expect(prompt).not.toContain('discussing general');
      expect(prompt).toContain('Keep your tone conversational');
      expect(prompt).toContain('Respond in Spanish');
    });

    it('should handle different formality levels', () => {
      const formalityLevels = [
        { formality: Formality.FORMAL, expectedText: 'formal' },
        { formality: Formality.PROFESSIONAL, expectedText: 'professional but conversational' },
        { formality: Formality.CASUAL, expectedText: 'casual and friendly' },
        { formality: Formality.CONVERSATIONAL, expectedText: 'conversational' },
      ];

      formalityLevels.forEach(({ formality, expectedText }) => {
        const context = {
          meetingType: MeetingType.MEETING,
          domain: Domain.GENERAL,
          formality,
          urgency: Urgency.LOW,
          confidence: 0.9,
        };

        const prompt = contextAwarenessService.generateSystemPrompt(context, 'English');
        expect(prompt).toContain(expectedText);
      });
    });
  });
});