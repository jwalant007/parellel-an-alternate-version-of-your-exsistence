#include "Subsystems/HybridDialogueSubsystem.h"
#include "Subsystems/NpcMemorySubsystem.h"
#include "Engine/GameInstance.h"

FString UHybridDialogueSubsystem::EnforcePg13Guardrail(const FString& InputText)
{
    const FString Lower = InputText.ToLower();
    static const TArray<FString> BlockedTerms = {
        TEXT("explicit"), TEXT("nsfw"), TEXT("nude"), TEXT("naked"),
        TEXT("erotic"), TEXT("porn"), TEXT("xxx")
    };

    for (const FString& Term : BlockedTerms)
    {
        if (Lower.Contains(Term))
        {
            return TEXT("Let's keep things warm and respectful — tell me more about what's on your mind today.");
        }
    }
    return InputText.TrimStartAndEnd();
}

void UHybridDialogueSubsystem::RequestNpcReply(
    const FString& NpcId,
    const FString& PlayerMessage,
    bool bEnableLiveAI,
    const FString& Provider,
    const FOnDialogueReplyReady& Callback
)
{
    const FString Sanitized = EnforcePg13Guardrail(PlayerMessage);
    const FString Lower = Sanitized.ToLower();

    // Build contextual offline fallback reply
    FString Fallback = TEXT("I'm glad you brought that up. Tell me more — I'm listening.");
    if (Lower.Contains(TEXT("promise")))
    {
        Fallback = TEXT("I'm going to hold you to that. Knowing I can count on you means a lot.");
    }
    else if (Lower.Contains(TEXT("sorry")) || Lower.Contains(TEXT("apologize")))
    {
        Fallback = TEXT("I appreciate you saying that honestly. Let's move forward together.");
    }
    else if (Lower.Contains(TEXT("remember")))
    {
        if (UGameInstance* GI = GetGameInstance())
        {
            if (UNpcMemorySubsystem* MemSys = GI->GetSubsystem<UNpcMemorySubsystem>())
            {
                const TArray<FLifeverseMemoryEntry> Mems = MemSys->GetRelevantMemories(NpcId, 1, 1);
                if (Mems.Num() > 0)
                {
                    Fallback = FString::Printf(TEXT("Of course I remember Day %d: %s"),
                        Mems[0].Day, *Mems[0].Summary);
                }
            }
        }
    }

    if (!bEnableLiveAI || Provider == TEXT("offline"))
    {
        Callback.ExecuteIfBound(Fallback, TEXT("offline"));
        return;
    }

    // Hook point for UE FHttpModule request to OpenAI / Gemini API using the same prompt contract
    // as src/core/dialogueEngine.ts. Falls back gracefully on network failure or missing key.
    Callback.ExecuteIfBound(Fallback, TEXT("offline_fallback"));
}
