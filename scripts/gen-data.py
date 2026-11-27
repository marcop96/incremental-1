"""Generate the game's static content files.

Run with `python scripts/gen-data.py` from the project root.
Keeping content generation in one place makes it easy to rebalance.
"""
import json
import os

os.makedirs("data", exist_ok=True)


def item(item_id, name, desc, value, icon, kind, heal=None, rarity=None):
    data = {
        "id": item_id,
        "name": name,
        "description": desc,
        "value": value,
        "icon": icon,
        "type": kind,
    }
    if heal is not None:
        data["heal"] = heal
    if rarity is not None:
        data["rarity"] = rarity
    return data


items = []

# --------------------------------------------------------------------------
# Logs
# --------------------------------------------------------------------------
logs = [
    (5001, "Normal Log", "A humble log from a normal tree.", 2, "🪵"),
    (5002, "Oak Log", "Sturdy oak, prized by carpenters.", 5, "🌳"),
    (5003, "Willow Log", "Pale and flexible willow wood.", 9, "🌿"),
    (5004, "Maple Log", "Sweet-smelling maple wood.", 16, "🍁"),
    (5005, "Yew Log", "Dense, ancient yew wood.", 28, "🌲"),
    (5006, "Magic Log", "The wood hums with latent magic.", 45, "🪄"),
    (5007, "Redwood Log", "Towering redwood, rich with resin.", 70, "🌴"),
    (5008, "Teak Log", "Warm, golden teak wood.", 22, "🪵"),
    (5009, "Mahogany Log", "Deep reddish mahogany.", 34, "🪵"),
    (5010, "Elder Log", "Wood from a tree older than memory.", 90, "🌳"),
]
for log_id, name, desc, value, icon in logs:
    items.append(item(log_id, name, desc, value, icon, "log"))

# --------------------------------------------------------------------------
# Fish (raw + cooked)
# --------------------------------------------------------------------------
raw_fish = [
    ("Shrimp", 10, "🐟", "🍤"),
    ("Sardine", 20, "🐟", "🍢"),
    ("Herring", 30, "🐟", "🍣"),
    ("Anchovy", 40, "🐟", "🍤"),
    ("Mackerel", 50, "🐟", "🍲"),
    ("Trout", 60, "🐟", "🍲"),
    ("Cod", 70, "🐟", "🍲"),
    ("Pike", 80, "🐟", "🍛"),
    ("Salmon", 90, "🐟", "🍣"),
    ("Tuna", 100, "🐟", "🍱"),
    ("Lobster", 120, "🦞", "🦞"),
    ("Swordfish", 150, "🐟", "🍽️"),
    ("Shark", 200, "🦈", "🦈"),
    ("Manta Ray", 250, "🐟", "🐟"),
    ("Whale", 300, "🐋", "🐋"),
]
heals = [8, 12, 16, 20, 25, 30, 35, 40, 45, 55, 70, 85, 100, 120, 150]
for index, (name, value, icon, cooked_icon) in enumerate(raw_fish):
    items.append(
        item(
            2001 + index,
            f"Raw {name}",
            f"Fresh {name.lower()}, ready to cook.",
            value,
            icon,
            "fish",
        )
    )
    items.append(
        item(
            2101 + index,
            f"Cooked {name}",
            f"Cooked {name.lower()}. Eat to restore health.",
            value * 2,
            cooked_icon,
            "food",
            heal=heals[index],
        )
    )

# --------------------------------------------------------------------------
# Ores
# --------------------------------------------------------------------------
ores = [
    (6001, "Copper Ore", "A lump of copper ore.", 5, "🟠"),
    (6002, "Tin Ore", "A lump of tin ore.", 5, "🪨"),
    (6003, "Iron Ore", "A lump of iron ore.", 10, "🔩"),
    (6004, "Coal", "A chunk of coal.", 15, "⚫"),
    (6005, "Gold Ore", "A glimmering lump of gold ore.", 20, "🟡"),
    (6006, "Mithril Ore", "A lump of pale mithril ore.", 25, "🔷"),
    (6007, "Adamantite Ore", "A lump of adamantite ore.", 30, "🟢"),
    (6008, "Runite Ore", "A lump of runite ore.", 50, "🟣"),
]
for ore_id, name, desc, value, icon in ores:
    items.append(item(ore_id, name, desc, value, icon, "ore"))

items.append(item(7001, "Ash", "What remains after a log has burned.", 1, "🌫️", "material"))

# --------------------------------------------------------------------------
# Monster loot
# --------------------------------------------------------------------------
loot = [
    (10001, "Goblin Dagger", "A crude dagger used by goblins.", 10, "🗡️", "common"),
    (10002, "Tattered Cloth", "A torn piece of goblin cloth.", 2, "🧵", "common"),
    (10003, "Bones", "The bones of a fallen creature.", 2, "🦴", "common"),
    (10004, "Magic Herb", "A rare herb with magical properties.", 50, "🌿", "uncommon"),
    (10005, "Ancient Relic", "A relic from a forgotten age.", 100, "🏺", "epic"),
    (10006, "Leather Armor", "Armor stitched from tough leather.", 75, "🥋", "uncommon"),
    (10007, "Battle Axe", "A heavy axe forged for war.", 150, "🪓", "uncommon"),
    (10008, "Fire Sword", "A blade that never stops burning.", 200, "🔥", "rare"),
    (10009, "Dragon Egg", "An egg of a great dragon.", 500, "🥚", "epic"),
    (10010, "Rare Potion", "A potion brewed from rare ingredients.", 300, "🧪", "epic"),
    (10011, "Gemstone", "A precious, glittering gemstone.", 250, "💎", "rare"),
    (10012, "Club", "A heavy club used by trolls.", 50, "🏏", "uncommon"),
    (10013, "Troll Hide", "Thick, mottled troll hide.", 100, "🟫", "uncommon"),
    (10014, "Broken Shield", "A shield that has seen better days.", 20, "🛡️", "common"),
    (10015, "Dark Crystal", "A crystal pulsing with dark energy.", 150, "🔮", "rare"),
    (10016, "Leather Boots", "Sturdy boots made from leather.", 30, "🥾", "uncommon"),
    (10017, "Stolen Pouch", "A pouch stolen by a bandit.", 40, "👝", "uncommon"),
    (10018, "Vampire Fang", "A long, sharp vampire fang.", 120, "🦷", "uncommon"),
    (10019, "Blood Potion", "A vial of thick, crimson liquid.", 200, "🩸", "rare"),
    (10020, "Dark Cloak", "A cloak woven from shadow.", 300, "🧥", "rare"),
    (10021, "Werewolf Fur", "Coarse fur from a werewolf.", 130, "🐺", "uncommon"),
    (10022, "Silver Claw", "A razor-sharp silver claw.", 260, "🪝", "rare"),
    (10023, "Moonstone", "A stone that glows with moonlight.", 350, "🌙", "rare"),
    (10024, "Giant's Club", "A club torn from an ancient tree.", 150, "🪵", "uncommon"),
    (10025, "Giant's Tooth", "A tooth the size of a fist.", 220, "🦷", "uncommon"),
    (10026, "Giant's Armor", "Armor sized for a giant.", 400, "🛡️", "rare"),
    (10027, "Phoenix Feather", "A feather that smoulders gently.", 250, "🪶", "uncommon"),
    (10028, "Flame Sword", "A sword wreathed in living flame.", 450, "🗡️", "rare"),
    (10029, "Phoenix Egg", "A warm egg, pulsing with rebirth.", 800, "🥚", "epic"),
    (10030, "Sword", "A plain but serviceable sword.", 50, "⚔️", "common"),
    (10031, "Ultra Rare", "A treasure of legendary rarity.", 1000, "🏆", "epic"),
    (10032, "Dragon Scale", "A scale from a dragon's hide.", 500, "🐲", "rare"),
]
for loot_id, name, desc, value, icon, rarity in loot:
    items.append(item(loot_id, name, desc, value, icon, "loot", rarity=rarity))

# Gear and consumables are laid over the loot table so drops become useful.
gear = {
    10001: ("weapon", {"attack": 1, "strength": 1}),
    10030: ("weapon", {"attack": 2, "strength": 2}),
    10012: ("weapon", {"attack": 3, "strength": 4}),
    10007: ("weapon", {"attack": 4, "strength": 5}),
    10024: ("weapon", {"attack": 8, "strength": 10}),
    10022: ("weapon", {"attack": 5, "strength": 4, "crit": 6}),
    10008: ("weapon", {"attack": 7, "strength": 9, "crit": 3}),
    10028: ("weapon", {"attack": 11, "strength": 13, "crit": 5}),
    10014: ("armor", {"defense": 2}),
    10006: ("armor", {"defense": 3, "hitpoints": 15}),
    10013: ("armor", {"defense": 3, "hitpoints": 10}),
    10032: ("armor", {"defense": 6, "hitpoints": 25}),
    10026: ("armor", {"defense": 8, "hitpoints": 40}),
    10016: ("trinket", {"defense": 1, "hitpoints": 5}),
    10020: ("trinket", {"defense": 2, "crit": 4}),
    10011: ("trinket", {"crit": 5}),
    10015: ("trinket", {"attack": 2, "strength": 2}),
    10018: ("trinket", {"attack": 2, "crit": 3}),
    10017: ("trinket", {"goldBonus": 10}),
    10005: ("trinket", {"goldBonus": 15, "hitpoints": 10}),
    10023: ("trinket", {"crit": 6, "hitpoints": 10}),
    10025: ("trinket", {"strength": 2}),
    10027: ("trinket", {"hitpoints": 15, "crit": 4}),
    10031: ("trinket", {"attack": 3, "strength": 3, "defense": 3, "crit": 3}),
    10009: ("trinket", {"strength": 5, "hitpoints": 20}),
    10029: ("trinket", {"hitpoints": 30}),
}
consumables = {10019: 60, 10010: 150}

for entry in items:
    if entry["id"] in gear:
        entry["type"] = "equipment"
        entry["slot"] = gear[entry["id"]][0]
        entry["stats"] = gear[entry["id"]][1]
    if entry["id"] in consumables:
        entry["type"] = "food"
        entry["heal"] = consumables[entry["id"]]

with open("data/items.json", "w", encoding="utf-8") as handle:
    json.dump(items, handle, indent=2, ensure_ascii=False)

# --------------------------------------------------------------------------
# Resources (skilling actions)
# --------------------------------------------------------------------------
resources = []
log_levels = [1, 15, 30, 45, 60, 75, 90, 35, 50, 85]
log_xp = [25, 37.5, 67.5, 100, 175, 250, 380, 85, 125, 315]
log_time = [1, 2, 4, 6, 8, 10, 12, 5, 7, 11]

for index, (log_id, name, _desc, _value, _icon) in enumerate(logs):
    resources.append(
        {
            "id": 1001 + index,
            "name": name,
            "skillName": "woodcutting",
            "requiredLevel": log_levels[index],
            "experienceGiven": log_xp[index],
            "timeToGather": log_time[index],
            "outputItemId": log_id,
        }
    )

fish_levels = [1, 5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 70, 80, 90, 99]
fish_xp = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 120, 150, 200, 250, 300]
fish_time = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]

for index, (name, _value, _icon, _cooked_icon) in enumerate(raw_fish):
    resources.append(
        {
            "id": 2001 + index,
            "name": f"Raw {name}",
            "skillName": "fishing",
            "requiredLevel": fish_levels[index],
            "experienceGiven": fish_xp[index],
            "timeToGather": fish_time[index],
            "outputItemId": 2001 + index,
        }
    )

for index, (log_id, name, _desc, _value, _icon) in enumerate(logs):
    resources.append(
        {
            "id": 3001 + index,
            "name": f"Burn {name}",
            "skillName": "firemaking",
            "requiredLevel": log_levels[index],
            "experienceGiven": log_xp[index],
            "timeToGather": min(log_time[index], 7),
            "inputItemId": log_id,
            "outputItemId": 7001,
        }
    )

for index, (name, _value, _icon, _cooked_icon) in enumerate(raw_fish):
    resources.append(
        {
            "id": 4001 + index,
            "name": f"Cook {name}",
            "skillName": "cooking",
            "requiredLevel": fish_levels[index],
            "experienceGiven": fish_xp[index],
            "timeToGather": min(fish_time[index], 12),
            "inputItemId": 2001 + index,
            "outputItemId": 2101 + index,
        }
    )

mining = [
    ("Copper Ore", 6001, 1, 17.5, 2),
    ("Tin Ore", 6002, 1, 17.5, 2),
    ("Iron Ore", 6003, 15, 35, 3),
    ("Coal", 6004, 30, 50, 4),
    ("Gold Ore", 6005, 40, 65, 5),
    ("Mithril Ore", 6006, 55, 80, 6),
    ("Adamantite Ore", 6007, 70, 95, 7),
    ("Runite Ore", 6008, 85, 125, 8),
]
for index, (name, output_id, level, xp, time) in enumerate(mining):
    resources.append(
        {
            "id": 5001 + index,
            "name": name,
            "skillName": "mining",
            "requiredLevel": level,
            "experienceGiven": xp,
            "timeToGather": time,
            "outputItemId": output_id,
        }
    )

with open("data/resources.json", "w", encoding="utf-8") as handle:
    json.dump(resources, handle, indent=2, ensure_ascii=False)

# --------------------------------------------------------------------------
# Monsters
# --------------------------------------------------------------------------
monsters = [
    dict(
        id=1,
        name="Goblin",
        icon="👺",
        level=1,
        health=8,
        attack=2,
        strength=2,
        defense=1,
        speed=2.2,
        gold=5,
        xp=15,
        drops=[("Bones", 100), ("Goblin Dagger", 25), ("Tattered Cloth", 20), ("Normal Log", 10)],
    ),
    dict(
        id=2,
        name="Bandit",
        icon="🥷",
        level=2,
        health=14,
        attack=3,
        strength=3,
        defense=1,
        speed=2.0,
        gold=8,
        xp=25,
        drops=[("Bones", 100), ("Leather Boots", 20), ("Stolen Pouch", 10), ("Sword", 5)],
    ),
    dict(
        id=3,
        name="Skeleton",
        icon="💀",
        level=3,
        health=18,
        attack=4,
        strength=4,
        defense=2,
        speed=2.5,
        gold=10,
        xp=35,
        drops=[("Bones", 100), ("Broken Shield", 30), ("Dark Crystal", 5)],
    ),
    dict(
        id=4,
        name="Orc",
        icon="👹",
        level=5,
        health=30,
        attack=5,
        strength=5,
        defense=3,
        speed=2.5,
        gold=15,
        xp=60,
        drops=[
            ("Bones", 100),
            ("Iron Ore", 40),
            ("Battle Axe", 15),
            ("Magic Herb", 10),
            ("Leather Armor", 5),
            ("Ancient Relic", 1),
        ],
    ),
    dict(
        id=5,
        name="Troll",
        icon="🧟",
        level=8,
        health=45,
        attack=7,
        strength=6,
        defense=5,
        speed=3.0,
        gold=30,
        xp=100,
        drops=[("Troll Hide", 100), ("Club", 25), ("Gemstone", 5), ("Rare Potion", 1)],
    ),
    dict(
        id=6,
        name="Vampire",
        icon="🧛",
        level=10,
        health=60,
        attack=10,
        strength=9,
        defense=6,
        speed=2.8,
        gold=60,
        xp=160,
        drops=[("Vampire Fang", 100), ("Blood Potion", 20), ("Dark Cloak", 5)],
    ),
    dict(
        id=7,
        name="Werewolf",
        icon="🐺",
        level=12,
        health=75,
        attack=12,
        strength=11,
        defense=8,
        speed=2.4,
        gold=80,
        xp=200,
        drops=[("Werewolf Fur", 100), ("Silver Claw", 15), ("Moonstone", 5)],
    ),
    dict(
        id=8,
        name="Giant",
        icon="🗿",
        level=15,
        health=110,
        attack=15,
        strength=14,
        defense=10,
        speed=3.2,
        gold=120,
        xp=300,
        drops=[("Giant's Club", 100), ("Giant's Tooth", 10), ("Giant's Armor", 5)],
    ),
    dict(
        id=9,
        name="Phoenix",
        icon="🔥",
        level=18,
        health=100,
        attack=17,
        strength=15,
        defense=9,
        speed=2.0,
        gold=180,
        xp=380,
        drops=[("Phoenix Feather", 100), ("Flame Sword", 10), ("Phoenix Egg", 1)],
    ),
    dict(
        id=10,
        name="Dragon",
        icon="🐉",
        level=20,
        health=160,
        attack=20,
        strength=18,
        defense=14,
        speed=3.0,
        gold=300,
        xp=600,
        drops=[("Dragon Scale", 100), ("Fire Sword", 10), ("Dragon Egg", 1), ("Ultra Rare", 1)],
    ),
]
for monster in monsters:
    monster["drops"] = [{"name": name, "chance": chance} for name, chance in monster["drops"]]

with open("data/monsters.json", "w", encoding="utf-8") as handle:
    json.dump(monsters, handle, indent=2, ensure_ascii=False)

print(f"items: {len(items)} | resources: {len(resources)} | monsters: {len(monsters)}")
