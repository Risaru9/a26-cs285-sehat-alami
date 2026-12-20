import chatContextService from './chatContextService.js';
import aiService from './aiService.js';

class ChatService {
  async generateAnswer({ question }) {
    const context =
      await chatContextService.getOperationalContext(question);

    const result = await aiService.generateAnswer({
      question,
      context,
    });

    return {
      result,
      context,
    };
  }
}

export default new ChatService();
