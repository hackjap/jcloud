export const calculateTokens = (text: string): number => {
  if (!text || typeof text !== 'string') return 0;
  
  const words = text.trim().split(/\s+/).filter(word => word.length > 0);
  const specialChars = text.match(/[^\w\s]/g) || [];
  
  return Math.max(words.length, Math.ceil(text.length / 4));
};

export const getContextSize = (content: string | Record<string, any>): string => {
  if (typeof content === 'string') {
    return calculateTokens(content).toLocaleString();
  }
  
  if (content && content.text) {
    return calculateTokens(content.text).toLocaleString();
  }
  
  return '0';
}; 