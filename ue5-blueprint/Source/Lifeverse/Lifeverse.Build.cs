using UnrealBuildTool;

public class Lifeverse : ModuleRules
{
    public Lifeverse(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;

        PublicDependencyModuleNames.AddRange(new string[] {
            "Core", "CoreUObject", "Engine", "InputCore",
            "EnhancedInput", "AIModule", "NavigationSystem",
            "Json", "JsonUtilities", "HTTP", "UMG", "Slate", "SlateCore"
        });
    }
}
