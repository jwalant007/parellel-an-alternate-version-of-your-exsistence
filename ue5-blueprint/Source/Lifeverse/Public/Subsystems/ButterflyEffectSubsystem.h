#pragma once

#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "Data/LifeverseDataTypes.h"
#include "ButterflyEffectSubsystem.generated.h"

DECLARE_DYNAMIC_MULTICAST_DELEGATE_OneParam(FOnButterflyTriggered, const FButterflyNodeData&, Node);

/**
 * UE5 C++ counterpart to src/core/butterflyEngine.ts
 * Tracks meaningful decision flags and triggers short-term, long-term, and hidden ripples.
 */
UCLASS()
class LIFEVERSE_API UButterflyEffectSubsystem : public UGameInstanceSubsystem
{
    GENERATED_BODY()

public:
    UPROPERTY(BlueprintAssignable) FOnButterflyTriggered OnButterflyTriggered;

    UFUNCTION(BlueprintCallable, Category = "Lifeverse|Butterfly")
    void RecordDecision(const FString& Flag, const FString& Label, int32 CurrentDay, const FString& NpcId);

    UFUNCTION(BlueprintCallable, Category = "Lifeverse|Butterfly")
    void EvaluateChains(ULifeverseScenarioAsset* Scenario, int32 CurrentDay);

    UFUNCTION(BlueprintPure, Category = "Lifeverse|Butterfly")
    bool HasFlag(const FString& Flag) const;

protected:
    UPROPERTY() TMap<FString, int32> DecisionDayMap;
    UPROPERTY() TSet<FString> TriggeredNodeIds;
};
