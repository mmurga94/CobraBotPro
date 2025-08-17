using CobraBotPro.Application.AgentServices;
using CobraBotPro.Infrastructure.AgentManagement;
using OpenAI;
using OpenAI.Chat;

namespace CobraBotPro.Infrastructure.AudioManagement;
internal class InterpreterService(OpenAIClient client)
    : IInterpreterService
{
    public async Task<string> GetTextToSpeech(string text)
    {
        ChatClient chatClient = client.GetChatClient(LLMModels.gpt5_nano);

        var messages = new List<ChatMessage>
{
    ChatMessage.CreateSystemMessage("""
Eres un conversor de texto‑de‑chat a texto‑para‑locución en español.
‑ Elimina emojis, marcas “✅”, guiones, etc.
‑ Mantén el mensaje original, solo adaptalo para que pueda ser hablado.
‑ Devuelve **solo** el texto listo para ser leído; nada más.
"""),
    ChatMessage.CreateUserMessage(text)
};

        ChatCompletion response = await chatClient.CompleteChatAsync(messages);

        return response.Content[0].Text;
    }
}
