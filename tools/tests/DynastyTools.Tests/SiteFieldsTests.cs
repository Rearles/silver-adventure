using System.Text.Json;
using DynastyTools.Models;
using DynastyTools.Serialization;
using Xunit;

namespace DynastyTools.Tests;

public class SiteFieldsTests
{
    [Fact]
    public void Fields_the_tools_do_not_know_survive_a_round_trip()
    {
        const string json = """
            {"people":[{"id":"p1","name":"Test person 1","visibility":"hidden","visibleTo":["a"],"bios":{"a":"own"}}]}
            """;

        var file = JsonSerializer.Deserialize<WorldPeopleFile>(json, WorldJson.Options)!;
        var saved = WorldJson.SerializePeople(file);

        Assert.Contains("visibleTo", saved);
        Assert.Contains("bios", saved);
    }
}
