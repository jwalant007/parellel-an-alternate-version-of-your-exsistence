#include "Subsystems/ButterflyEffectSubsystem.h"

void UButterflyEffectSubsystem::RecordDecision(
    const FString& Flag,
    const FString& Label,
    int32 CurrentDay,
    const FString& NpcId
)
{
    if (!Flag.IsEmpty() && !DecisionDayMap.Contains(Flag))
    {
        DecisionDayMap.Add(Flag, CurrentDay);
    }
    UE_LOG(LogTemp, Log, TEXT("[LIFEVERSE][Butterfly] Day %d Decision recorded: %s (%s) NPC=%s"),
        CurrentDay, *Flag, *Label, *NpcId);
}

bool UButterflyEffectSubsystem::HasFlag(const FString& Flag) const
{
    return DecisionDayMap.Contains(Flag);
}

void UButterflyEffectSubsystem::EvaluateChains(ULifeverseScenarioAsset* Scenario, int32 CurrentDay)
{
    if (!Scenario) return;

    for (const FButterflyNodeData& Node : Scenario->ButterflyChains)
    {
        if (TriggeredNodeIds.Contains(Node.Id)) continue;

        const int32* OriginDayPtr = DecisionDayMap.Find(Node.DecisionFlag);
        if (!OriginDayPtr) continue;
        if (CurrentDay - *OriginDayPtr < Node.DayDelay) continue;

        bool bRequiresOk = true;
        for (const FString& Req : Node.RequiresFlags)
        {
            if (!DecisionDayMap.Contains(Req))
            {
                bRequiresOk = false;
                break;
            }
        }
        if (!bRequiresOk) continue;

        bool bForbiddenHit = false;
        for (const FString& Forb : Node.ForbidsFlags)
        {
            if (DecisionDayMap.Contains(Forb))
            {
                bForbiddenHit = true;
                break;
            }
        }
        if (bForbiddenHit) continue;

        // Trigger Butterfly Effect ripple
        TriggeredNodeIds.Add(Node.Id);
        if (!Node.UnlocksFlag.IsEmpty())
        {
            DecisionDayMap.Add(Node.UnlocksFlag, CurrentDay);
        }

        OnButterflyTriggered.Broadcast(Node);
        UE_LOG(LogTemp, Log, TEXT("[LIFEVERSE][Butterfly] Triggered %s on Day %d"),
            *Node.Id, CurrentDay);
    }
}
