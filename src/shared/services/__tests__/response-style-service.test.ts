import { responseStyleService } from '../response-style-service';
import { ResponseStyle } from '../../types/response-styles';

describe('ResponseStyleService', () => {
  const input = "Authentication is a security mechanism used to verify user identity. It's basically how we check people!";

  test('applyStyle FORMAL', () => {
    const result = responseStyleService.applyStyle(input, ResponseStyle.FORMAL);
    expect(result.style).toBe(ResponseStyle.FORMAL);
    expect(result.styled).not.toContain("It's");
    expect(result.styled).toContain("It is");
    expect(result.styled).not.toContain("basically");
    expect(result.styled).not.toContain("!");
    expect(result.styled).toContain(".");
  });

  test('applyStyle CASUAL', () => {
    const result = responseStyleService.applyStyle(input, ResponseStyle.CASUAL);
    expect(result.style).toBe(ResponseStyle.CASUAL);
    expect(result.styled.toLowerCase()).toContain("basically");
  });

  test('applyStyle ELI5', () => {
    const result = responseStyleService.applyStyle("Authentication is a mechanism", ResponseStyle.ELI5);
    expect(result.styled.toLowerCase()).toContain("proving who you are");
    expect(result.styled.toLowerCase()).toContain("way");
  });

  test('applyStyle BULLET_POINTS', () => {
    const result = responseStyleService.applyStyle(input, ResponseStyle.BULLET_POINTS);
    expect(result.styled).toContain("•");
    expect(result.styled).toContain("Summary:");
  });

  test('metadata generation', () => {
    const result = responseStyleService.applyStyle("One two three four", ResponseStyle.FORMAL);
    expect(result.metadata.wordCount).toBe(4);
    expect(result.metadata.characterCount).toBe(18);
    expect(result.metadata.readingTime).toBeGreaterThan(0);
  });

  test('getStyleDescription', () => {
    expect(responseStyleService.getStyleDescription(ResponseStyle.FORMAL)).toBeDefined();
    expect(responseStyleService.getStyleDescription(ResponseStyle.CASUAL)).toBeDefined();
  });

  test('validateStyle', () => {
    expect(responseStyleService.validateStyle('formal')).toBe(true);
    expect(responseStyleService.validateStyle('invalid')).toBe(false);
  });

  test('edge cases', () => {
    const emptyResult = responseStyleService.applyStyle('', ResponseStyle.FORMAL);
    expect(emptyResult.styled).toBe('');
    expect(emptyResult.metadata.wordCount).toBe(0);
  });
});
