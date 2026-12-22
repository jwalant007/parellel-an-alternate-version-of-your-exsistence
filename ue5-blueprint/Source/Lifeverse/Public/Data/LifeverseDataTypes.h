#pragma once

#include "CoreMinimal.h"
#include "Engine/DataAsset.h"
#include "LifeverseDataTypes.generated.h"

/**
 * Mirrors shared/schemas/butterfly.schema.json
 */
UENUM(BlueprintType)
enum class EButterflyHorizon : uint8
{
    Short UMETA(DisplayName = "Short-Term"),
    Long UMETA(DisplayName = "Long-Term"),
    Hidden UMETA(DisplayName = "Hidden")
};

USTRUCT(BlueprintType)
struct FButterflyNodeData
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadWrite) FString Id;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) FString Title;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) FString DecisionFlag;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) TArray<FString> RequiresFlags;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) TArray<FString> ForbidsFlags;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) EButterflyHorizon Horizon = EButterflyHorizon::Short;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) int32 DayDelay = 1;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) FText EffectSummary;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) FString UnlocksFlag;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) FString TargetNpcId;
};

/**
 * Mirrors src/types/game.ts MemoryEntry
 */
USTRUCT(BlueprintType)
struct FLifeverseMemoryEntry
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadWrite) FString MemoryId;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) FString NpcId;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) FString MemoryType;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) FString Summary;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) int32 Day = 1;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) float Hour = 8.0f;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) int32 Importance = 5;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) int32 EmotionalValence = 1;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) TArray<FString> Tags;
};

/**
 * Mirrors src/types/game.ts RelationshipState
 */
USTRUCT(BlueprintType)
struct FLifeverseRelationshipState
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadWrite) FString NpcId;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) float Affinity = 0.0f;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) float Trust = 20.0f;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) float Romance = 0.0f;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) float Compatibility = 60.0f;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) float EmotionalConnection = 20.0f;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) float Jealousy = 0.0f;
    UPROPERTY(EditAnywhere, BlueprintReadWrite) FString Stage = TEXT("stranger");
};

/**
 * Mirrors shared/schemas/scenario.schema.json
 * Author additional scenarios as UDataAsset instances with zero core code changes.
 */
UCLASS(BlueprintType)
class LIFEVERSE_API ULifeverseScenarioAsset : public UPrimaryDataAsset
{
    GENERATED_BODY()

public:
    UPROPERTY(EditAnywhere, BlueprintReadOnly) FString ScenarioId;
    UPROPERTY(EditAnywhere, BlueprintReadOnly) FText Title;
    UPROPERTY(EditAnywhere, BlueprintReadOnly) FText Subtitle;
    UPROPERTY(EditAnywhere, BlueprintReadOnly) FString LocationName;
    UPROPERTY(EditAnywhere, BlueprintReadOnly) int32 StartingAge = 16;
    UPROPERTY(EditAnywhere, BlueprintReadOnly) TArray<FButterflyNodeData> ButterflyChains;
};
