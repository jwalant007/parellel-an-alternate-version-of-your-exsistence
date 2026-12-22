#pragma once

#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "Data/LifeverseDataTypes.h"
#include "NpcMemorySubsystem.generated.h"

/**
 * UE5 C++ counterpart to src/core/memoryEngine.ts
 * Stores persistent NPC memories with importance scoring and relevance retrieval.
 */
UCLASS()
class LIFEVERSE_API UNpcMemorySubsystem : public UGameInstanceSubsystem
{
    GENERATED_BODY()

public:
    UFUNCTION(BlueprintCallable, Category = "Lifeverse|Memory")
    void AddMemory(const FLifeverseMemoryEntry& Entry, int32 MaxPerNpc = 40);

    UFUNCTION(BlueprintPure, Category = "Lifeverse|Memory")
    TArray<FLifeverseMemoryEntry> GetRelevantMemories(const FString& NpcId, int32 CurrentDay, int32 Limit = 6) const;

    UFUNCTION(BlueprintPure, Category = "Lifeverse|Memory")
    FString BuildPromptMemoryBlock(const FString& NpcId, int32 CurrentDay) const;

protected:
    UPROPERTY() TArray<FLifeverseMemoryEntry> Memories;
};
