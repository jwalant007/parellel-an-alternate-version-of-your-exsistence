#pragma once

#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "Data/LifeverseDataTypes.h"
#include "HybridDialogueSubsystem.generated.h"

DECLARE_DYNAMIC_DELEGATE_TwoParams(FOnDialogueReplyReady, const FString&, ReplyText, const FString&, Source);

/**
 * UE5 C++ counterpart to src/core/dialogueEngine.ts
 * Combines pre-written DataAsset beats with optional LLM HTTP calls, PG-13 guardrails, and deterministic offline fallback.
 */
UCLASS()
class LIFEVERSE_API UHybridDialogueSubsystem : public UGameInstanceSubsystem
{
    GENERATED_BODY()

public:
    UFUNCTION(BlueprintCallable, Category = "Lifeverse|Dialogue")
    void RequestNpcReply(
        const FString& NpcId,
        const FString& PlayerMessage,
        bool bEnableLiveAI,
        const FString& Provider,
        const FOnDialogueReplyReady& Callback
    );

    UFUNCTION(BlueprintPure, Category = "Lifeverse|Dialogue")
    static FString EnforcePg13Guardrail(const FString& InputText);
};
