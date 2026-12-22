#include "Subsystems/NpcMemorySubsystem.h"

void UNpcMemorySubsystem::AddMemory(const FLifeverseMemoryEntry& Entry, int32 MaxPerNpc)
{
    Memories.Insert(Entry, 0);

    TArray<int32> NpcIndices;
    for (int32 i = 0; i < Memories.Num(); ++i)
    {
        if (Memories[i].NpcId == Entry.NpcId)
        {
            NpcIndices.Add(i);
        }
    }

    if (NpcIndices.Num() <= MaxPerNpc) return;

    // Sort indices by importance + recency score descending
    NpcIndices.Sort([this](int32 A, int32 B)
    {
        const float ScoreA = Memories[A].Importance * 2.0f + Memories[A].Day * 0.25f;
        const float ScoreB = Memories[B].Importance * 2.0f + Memories[B].Day * 0.25f;
        return ScoreA > ScoreB;
    });

    TSet<FString> KeepIds;
    for (int32 k = 0; k < MaxPerNpc && k < NpcIndices.Num(); ++k)
    {
        KeepIds.Add(Memories[NpcIndices[k]].MemoryId);
    }

    Memories.RemoveAll([&Entry, &KeepIds](const FLifeverseMemoryEntry& M)
    {
        return M.NpcId == Entry.NpcId && !KeepIds.Contains(M.MemoryId);
    });
}

TArray<FLifeverseMemoryEntry> UNpcMemorySubsystem::GetRelevantMemories(
    const FString& NpcId,
    int32 CurrentDay,
    int32 Limit
) const
{
    struct FScoredMemory
    {
        FLifeverseMemoryEntry Entry;
        float Score;
    };

    TArray<FScoredMemory> Scored;
    for (const FLifeverseMemoryEntry& M : Memories)
    {
        if (M.NpcId != NpcId) continue;
        const float Recency = FMath::Max(0.0f, 10.0f - (CurrentDay - M.Day) * 0.15f);
        const bool bHighType = M.MemoryType == TEXT("promise")
            || M.MemoryType == TEXT("secret")
            || M.MemoryType == TEXT("argument")
            || M.MemoryType == TEXT("romance");
        const float TypeBoost = bHighType ? 3.0f : 0.0f;
        Scored.Add({ M, M.Importance * 1.6f + Recency + TypeBoost });
    }

    Scored.Sort([](const FScoredMemory& A, const FScoredMemory& B)
    {
        return A.Score > B.Score;
    });

    TArray<FLifeverseMemoryEntry> Result;
    for (int32 i = 0; i < Scored.Num() && i < Limit; ++i)
    {
        Result.Add(Scored[i].Entry);
    }
    return Result;
}

FString UNpcMemorySubsystem::BuildPromptMemoryBlock(const FString& NpcId, int32 CurrentDay) const
{
    const TArray<FLifeverseMemoryEntry> Top = GetRelevantMemories(NpcId, CurrentDay, 6);
    if (Top.Num() == 0) return TEXT("No notable shared memories yet.");

    FString Out;
    for (const FLifeverseMemoryEntry& M : Top)
    {
        Out += FString::Printf(TEXT("- Day %d [%s]: %s\n"), M.Day, *M.MemoryType, *M.Summary);
    }
    return Out;
}
