using CobraBotPro.Application.AgentServices;
using CobraBotPro.Application.AgentServices.ChatService.Models;
using OpenAI;
using OpenAI.Chat;
using System.Text.Json;

namespace CobraBotPro.Infrastructure.AgentManagement;

internal class LLMDataParser : IDataParser
{
    private readonly OpenAIClient _chatClient;

    public LLMDataParser(OpenAIClient chatClient)
    {
        _chatClient = chatClient;
    }

    public async Task<object?> ParseDataFromResponse(ActionType actionType, string agentResponse, string originalMessage)
    {
        try
        {
            ChatClient chatClient = _chatClient.GetChatClient(LLMModels.Gpt4_1Nano);
            var prompt = CreateParsingPrompt(actionType, agentResponse, originalMessage);
            var response = await chatClient.CompleteChatAsync(prompt);
            return ParseResponseByActionType(actionType, response.Value.Content[0].Text);
        }
        catch (Exception)
        {
            // Log error and return null
            return null;
        }
    }

    private string CreateParsingPrompt(ActionType actionType, string agentResponse, string originalMessage)
    {
        return actionType switch
        {
            ActionType.CREAR_DEUDA => CreateDebtCreatedPrompt(agentResponse, originalMessage),
            ActionType.CREAR_DEUDOR => CreateDebtorCreatedPrompt(agentResponse, originalMessage),
            ActionType.CREAR_DEUDOR_Y_DEUDA => CreateDebtorAndDebtCreatedPrompt(agentResponse, originalMessage),
            ActionType.REGISTRAR_PAGO => CreatePaymentAddedPrompt(agentResponse, originalMessage),
            ActionType.CONSULTAR_DEUDORES => CreateDebtorsListPrompt(agentResponse, originalMessage),
            ActionType.CONSULTAR_DEUDAS => CreateDebtsListPrompt(agentResponse, originalMessage),
            ActionType.CONSULTAR_PAGOS => CreatePaymentsListPrompt(agentResponse, originalMessage),
            _ => CreateGenericPrompt(agentResponse, originalMessage)
        };
    }

    private string CreateDebtCreatedPrompt(string agentResponse, string originalMessage)
    {
        return $@"Usuario pidió: ""{originalMessage}""
Asistente respondió: ""{agentResponse}""

Extrae la información de la DEUDA CREADA. Responde ÚNICAMENTE con JSON:

{{
  ""debtorName"": ""Nombre completo del deudor"",
  ""amount"": monto_numerico,
  ""description"": ""descripción o concepto"",
  ""createdDate"": ""2025-01-25T00:00:00Z""
}}

Si no encuentras algún dato, usa valores por defecto razonables.";
    }

    private string CreateDebtorCreatedPrompt(string agentResponse, string originalMessage)
    {
        return $@"Usuario pidió: ""{originalMessage}""
Asistente respondió: ""{agentResponse}""

Extrae la información del DEUDOR CREADO. Responde ÚNICAMENTE con JSON:

{{
  ""firstName"": ""Nombre"",
  ""lastName"": ""Apellido""
}}";
    }

    private string CreateDebtorAndDebtCreatedPrompt(string agentResponse, string originalMessage)
    {
        return $@"Usuario pidió: ""{originalMessage}""
Asistente respondió: ""{agentResponse}""

Se creó un deudor Y una deuda. Extrae ambas informaciones. Responde ÚNICAMENTE con JSON:

{{
  ""debtor"": {{
    ""firstName"": ""Nombre"",
    ""lastName"": ""Apellido""
  }},
  ""debt"": {{
    ""debtorName"": ""Nombre completo"",
    ""amount"": monto_numerico,
    ""description"": ""descripción"",
    ""createdDate"": ""2025-01-25T00:00:00Z""
  }}
}}";
    }

    private string CreatePaymentAddedPrompt(string agentResponse, string originalMessage)
    {
        return $@"Usuario pidió: ""{originalMessage}""
Asistente respondió: ""{agentResponse}""

Extrae la información del PAGO REGISTRADO. Responde ÚNICAMENTE con JSON:

{{
  ""debtorName"": ""Nombre del deudor"",
  ""amount"": monto_numerico,
  ""paymentType"": ""Cascada o Directo"",
  ""paymentDate"": ""2025-01-25T00:00:00Z""
}}";
    }

    private string CreateDebtorsListPrompt(string agentResponse, string originalMessage)
    {
        return $@"Usuario pidió: ""{originalMessage}""
Asistente respondió: ""{agentResponse}""

Extrae información de la LISTA DE DEUDORES mencionada. Responde ÚNICAMENTE con JSON:

{{
  ""totalCount"": numero_total_deudores,
  ""debtors"": [
    {{
      ""fullName"": ""Nombre completo"",
      ""totalDebt"": monto_total_adeudado,
      ""accountsCount"": numero_cuentas
    }}
  ]
}}

Si no hay detalles específicos, usa datos generales mencionados.";
    }

    private string CreateDebtsListPrompt(string agentResponse, string originalMessage)
    {
        return $@"Usuario pidió: ""{originalMessage}""
Asistente respondió: ""{agentResponse}""

Extrae información de las DEUDAS consultadas. Responde ÚNICAMENTE con JSON:

{{
  ""totalAmount"": monto_total,
  ""totalCount"": numero_deudas,
  ""debts"": [
    {{
      ""debtorName"": ""Nombre del deudor"",
      ""amount"": monto,
      ""balance"": saldo_pendiente,
      ""description"": ""descripción""
    }}
  ]
}}";
    }

    private string CreatePaymentsListPrompt(string agentResponse, string originalMessage)
    {
        return $@"Usuario pidió: ""{originalMessage}""
Asistente respondió: ""{agentResponse}""

Extrae información de los PAGOS consultados. Responde ÚNICAMENTE con JSON:

{{
  ""totalAmount"": monto_total,
  ""totalCount"": numero_pagos,
  ""payments"": [
    {{
      ""debtorName"": ""Nombre del deudor"",
      ""amount"": monto,
      ""paymentDate"": ""2025-01-25T00:00:00Z"",
      ""paymentType"": ""tipo""
    }}
  ]
}}";
    }

    private string CreateGenericPrompt(string agentResponse, string originalMessage)
    {
        return $@"Usuario pidió: ""{originalMessage}""
Asistente respondió: ""{agentResponse}""

Extrae cualquier información relevante mencionada. Responde ÚNICAMENTE con JSON:

{{
  ""message"": ""resumen de la información"",
  ""data"": null
}}";
    }


    private object? ParseResponseByActionType(ActionType actionType, string response)
    {
        try
        {
            var cleanResponse = CleanJsonResponse(response);
            var jsonDoc = JsonDocument.Parse(cleanResponse);

            return actionType switch
            {
                ActionType.CREAR_DEUDA => ParseDebtCreatedData(jsonDoc),
                ActionType.CREAR_DEUDOR => ParseDebtorCreatedData(jsonDoc),
                ActionType.CREAR_DEUDOR_Y_DEUDA => ParseDebtorAndDebtCreatedData(jsonDoc),
                ActionType.REGISTRAR_PAGO => ParsePaymentAddedData(jsonDoc),
                ActionType.CONSULTAR_DEUDORES => ParseDebtorsListData(jsonDoc),
                ActionType.CONSULTAR_DEUDAS => ParseDebtsListData(jsonDoc),
                ActionType.CONSULTAR_PAGOS => ParsePaymentsListData(jsonDoc),
                _ => null
            };
        }
        catch
        {
            return null;
        }
    }

    private string CleanJsonResponse(string response)
    {
        var cleanResponse = response.Trim();
        if (cleanResponse.StartsWith("```json"))
        {
            cleanResponse = cleanResponse.Substring(7);
        }
        if (cleanResponse.EndsWith("```"))
        {
            cleanResponse = cleanResponse.Substring(0, cleanResponse.Length - 3);
        }
        return cleanResponse.Trim();
    }

    private DebtCreatedData ParseDebtCreatedData(JsonDocument jsonDoc)
    {
        var root = jsonDoc.RootElement;
        return new DebtCreatedData
        {
            DebtorName = root.GetProperty("debtorName").GetString() ?? "",
            Amount = root.GetProperty("amount").GetDecimal(),
            Description = root.GetProperty("description").GetString() ?? "",
            CreatedDate = DateTime.TryParse(root.GetProperty("createdDate").GetString(), out var date) ? date : DateTime.UtcNow
        };
    }

    private DebtorCreatedData ParseDebtorCreatedData(JsonDocument jsonDoc)
    {
        var root = jsonDoc.RootElement;
        return new DebtorCreatedData
        {
            FirstName = root.GetProperty("firstName").GetString() ?? "",
            LastName = root.GetProperty("lastName").GetString() ?? ""
        };
    }

    private DebtorAndDebtCreatedData ParseDebtorAndDebtCreatedData(JsonDocument jsonDoc)
    {
        var root = jsonDoc.RootElement;
        var debtorJson = root.GetProperty("debtor");
        var debtJson = root.GetProperty("debt");

        return new DebtorAndDebtCreatedData
        {
            Debtor = new DebtorCreatedData
            {
                FirstName = debtorJson.GetProperty("firstName").GetString() ?? "",
                LastName = debtorJson.GetProperty("lastName").GetString() ?? ""
            },
            Debt = new DebtCreatedData
            {
                DebtorName = debtJson.GetProperty("debtorName").GetString() ?? "",
                Amount = debtJson.GetProperty("amount").GetDecimal(),
                Description = debtJson.GetProperty("description").GetString() ?? "",
                CreatedDate = DateTime.TryParse(debtJson.GetProperty("createdDate").GetString(), out var date) ? date : DateTime.UtcNow
            }
        };
    }

    private PaymentAddedData ParsePaymentAddedData(JsonDocument jsonDoc)
    {
        var root = jsonDoc.RootElement;
        return new PaymentAddedData
        {
            DebtorName = root.GetProperty("debtorName").GetString() ?? "",
            Amount = root.GetProperty("amount").GetDecimal(),
            PaymentType = root.GetProperty("paymentType").GetString() ?? "",
            PaymentDate = DateTime.TryParse(root.GetProperty("paymentDate").GetString(), out var date) ? date : DateTime.UtcNow
        };
    }

    private DebtorsListData ParseDebtorsListData(JsonDocument jsonDoc)
    {
        var root = jsonDoc.RootElement;
        var debtorsArray = root.GetProperty("debtors");
        
        var debtors = new List<DebtorSummaryData>();
        foreach (var debtorElement in debtorsArray.EnumerateArray())
        {
            debtors.Add(new DebtorSummaryData
            {
                FullName = debtorElement.GetProperty("fullName").GetString() ?? "",
                TotalDebt = debtorElement.TryGetProperty("totalDebt", out var totalDebt) ? totalDebt.GetDecimal() : 0,
                AccountsCount = debtorElement.TryGetProperty("accountsCount", out var accountsCount) ? accountsCount.GetInt32() : 0
            });
        }

        return new DebtorsListData
        {
            TotalCount = root.GetProperty("totalCount").GetInt32(),
            Debtors = debtors
        };
    }

    private DebtsListData ParseDebtsListData(JsonDocument jsonDoc)
    {
        var root = jsonDoc.RootElement;
        var debtsArray = root.GetProperty("debts");
        
        var debts = new List<DebtSummaryData>();
        foreach (var debtElement in debtsArray.EnumerateArray())
        {
            debts.Add(new DebtSummaryData
            {
                DebtorName = debtElement.GetProperty("debtorName").GetString() ?? "",
                Amount = debtElement.GetProperty("amount").GetDecimal(),
                Balance = debtElement.TryGetProperty("balance", out var balance) ? balance.GetDecimal() : 0,
                Description = debtElement.TryGetProperty("description", out var desc) ? desc.GetString() ?? "" : ""
            });
        }

        return new DebtsListData
        {
            TotalAmount = root.GetProperty("totalAmount").GetDecimal(),
            TotalCount = root.GetProperty("totalCount").GetInt32(),
            Debts = debts
        };
    }

    private PaymentsListData ParsePaymentsListData(JsonDocument jsonDoc)
    {
        var root = jsonDoc.RootElement;
        var paymentsArray = root.GetProperty("payments");
        
        var payments = new List<PaymentSummaryData>();
        foreach (var paymentElement in paymentsArray.EnumerateArray())
        {
            payments.Add(new PaymentSummaryData
            {
                DebtorName = paymentElement.GetProperty("debtorName").GetString() ?? "",
                Amount = paymentElement.GetProperty("amount").GetDecimal(),
                PaymentDate = DateTime.TryParse(paymentElement.GetProperty("paymentDate").GetString(), out var date) ? date : DateTime.UtcNow,
                PaymentType = paymentElement.TryGetProperty("paymentType", out var type) ? type.GetString() ?? "" : ""
            });
        }

        return new PaymentsListData
        {
            TotalAmount = root.GetProperty("totalAmount").GetDecimal(),
            TotalCount = root.GetProperty("totalCount").GetInt32(),
            Payments = payments
        };
    }
}