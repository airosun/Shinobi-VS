# Shinobi-VS kit draft. A = Attack, C = Counter, G = Grab.
# Each entry: id: (Nature name, Nature text, SJ name, SJ type, SJ cost, SJ text, ST name, ST text, TF or None)
# TF: (form name, ATK change, Nature name, Nature text, SJ name, type, cost, text, ST name, ST text)

K = {}
def k(i, nat, nt, sj, ty, co, sjt, st, stt, tf=None): K[i] = (nat, nt, sj, ty, co, sjt, st, stt, tf)

# ---------------- Team 7 ----------------
k('naruto_p1', 'Uzumaki Vitality', 'Heal 2 at the end of every turn.',
  'Shadow Clone Barrage', 'A', 2, '+4 damage. If it loses, you take 4 less damage (clones take the hit).',
  'Rasengan', '17 damage.',
  ('Nine-Tails Cloak (One Tail)', 3, 'Red Chakra', 'Heal 3 at the end of every turn. Your wins deal +2 while you are below 50% HP.',
   'Chakra Claw', 'A', 2, '+5 damage and Burn 2 (2 turns).', 'Cloak Rasengan', '22 damage + Stagger.'))
k('naruto_ship', 'Uzumaki Vitality', 'Heal 2 at the end of every turn.',
  'Shadow Clone Feint', 'C', 2, '+5 damage. If it wins, your next Attack win deals +3.',
  'Wind Style: Rasenshuriken', '20 damage + Weaken 3. You take Recoil 3 (it tears up your arm).',
  ('Nine-Tails Cloak (Four Tails)', 4, 'Rampaging Fox', 'Your wins deal +3, but you take Recoil 2 at the end of every turn. Immune to Genjutsu.',
   'Chakra Arm Grab', 'G', 2, '+6 damage and Burn 3 (1 turn).', 'Mini Tailed Beast Bomb', '28 damage. You take Recoil 5.'))
k('naruto_sage', 'Sage Senses', 'Heal 2 at the end of every turn. When you win with Counter, Gain 1 extra.',
  'Frog Kata', 'C', 2, '+7 damage. Ignores Armor and Weaken.',
  'Sage Art: Massive Rasengan Barrage', '24 damage + Stagger.',
  ('Nine-Tails Cloak (Six Tails)', 4, "Saiken's Slime", 'Every win also Poisons 2 (2 turns). You take 2 less damage from Attack wins.',
   'Corrosive Bubble Spit', 'C', 2, '+5 damage and Weaken 3.', 'Acid Tailed Beast Bomb', '26 damage + Poison 3 (2 turns).'))
k('naruto_war', 'Kurama Link', 'Heal 3 at the end of every turn. Immune to Genjutsu. Your wins deal +2 while you have 8+ Chakra.',
  'Tailed Beast Rasengan', 'A', 3, '+9 damage and Stagger.',
  'Tailed Beast Bomb', '30 damage + Burn 3 (2 turns).',
  ('Sage of Six Paths Mode', 3, 'Truth-Seeking Orbs', 'Heal 3 at the end of every turn. Immune to Genjutsu, Stagger and Paralyze. Every win also Drains 1.',
   'Six Paths: Ultra-Big Ball Rasenshuriken', 'A', 3, '+11 damage. Ignores Armor and Weaken.', 'Six Paths: Chibaku Tensei', '34 damage + Paralyze + Lock Counter.'))
k('sasuke_p1', 'Sharingan', 'When you lose to the same basic action two turns in a row, your next win deals +4 (you read it).',
  'Lion Combo', 'G', 2, '+5 damage and Stagger.',
  'Chidori', '18 damage.',
  ('Curse Mark (Level 1)', 2, 'Cursed Seal of Heaven', 'Your wins deal +3, but you take Recoil 1 at the end of every turn.',
   'Fire Style: Phoenix Flower', 'A', 2, '+4 damage and Burn 2 (2 turns).', 'Cursed Chidori', '22 damage. You take Recoil 3.'))
k('sasuke_ship', 'Sharingan', 'When you lose to the same basic action two turns in a row, your next win deals +4. Immune to Genjutsu.',
  'Chidori Stream', 'C', 2, '+5 damage and Paralyze.',
  'Kirin', '24 damage that ignores Armor.',
  ('Curse Mark (Level 2)', 3, 'Cursed Wings', 'Your wins deal +3. Your Counter wins also Burn 2 (1 turn).',
   'Chidori Spear', 'A', 2, '+7 damage.', 'Cursed Kirin', '28 damage that ignores Armor. You take Recoil 4.'))
k('sasuke_ms', 'Mangekyō Sharingan', 'Immune to Genjutsu. Your Burns last 1 extra turn.',
  'Amaterasu', 'C', 3, '+3 damage and Burn 4 (2 turns).',
  'Blaze Release: Kagutsuchi', '22 damage + Burn 3 (2 turns).',
  ("Susano'o", 2, "Susano'o Ribcage", 'Armor 4 every turn. Your Burns last 1 extra turn.',
   "Susano'o Grip", 'G', 2, '+6 damage and Lock Attack.', "Susano'o: Flame Arrow", '28 damage + Burn 3 (2 turns).'))
k('sasuke_war', 'Eternal Mangekyō', 'Immune to Genjutsu. Your Burns last 1 extra turn. When you win with your Special Jutsu, Gain 1.',
  'Amaterasu Blade', 'A', 3, '+8 damage and Burn 3 (1 turn).',
  'Indra\'s Arrow (Partial)', '28 damage that ignores Armor.',
  ('Rinne-Sharingan', 3, 'Amenotejikara', 'Immune to Genjutsu, Stagger and Paralyze. Once per turn, after a tie, swap places: your next win deals +4.',
   'Chidori Sharp Spear', 'C', 3, '+10 damage and Lock Grab.', "Indra's Arrow", '36 damage that ignores Armor and Weaken.'))
k('sakura_p1', 'Genjutsu Talent', 'You are immune to Genjutsu. Your Counter wins deal +1.',
  'Kunai Toss', 'C', 1, '+2 damage.',
  "Inner Sakura's Punch", '12 damage + Weaken 2.')
k('sakura_shippuden', 'Perfect Chakra Control', 'Your Special Jutsu costs 1 less (min 1). Heal 3 whenever you win with Counter.',
  'Cherry Blossom Impact', 'A', 2, '+7 damage and Stagger.',
  'Heavenly Foot of Pain', '20 damage + Heal 4.')
k('sakura_war', 'Perfect Chakra Control', 'Your Special Jutsu costs 1 less (min 1). Heal 3 whenever you win with Counter.',
  'Cherry Blossom Clash', 'A', 2, '+8 damage and Stagger.',
  'Shannaro! Ground Splitter', '24 damage + Heal 6.',
  ('Strength of a Hundred Seal', 2, 'Creation Rebirth', 'Heal 5 at the end of every turn.',
   'Hundred Healings Haymaker', 'A', 2, '+9 damage. Heal 3.', 'Byakugō Haymaker', '30 damage + Stagger.'))
k('kakashi_p1', 'Copy Ninja', 'The first time the opponent wins with their Special Jutsu, you copy it: it becomes a second Special Jutsu for you.',
  'Lightning Blade', 'A', 2, '+7 damage.',
  'Summoning: Earth-Style Tracking Fangs', '16 damage + Paralyze + Lock Counter.')
k('kakashi_ship', 'Copy Ninja', 'The first time the opponent wins with their Special Jutsu, you copy it: it becomes a second Special Jutsu for you.',
  'Lightning Hound', 'C', 2, '+6 damage and Paralyze.',
  'Lightning Blade: Purple Lightning', '22 damage that ignores Armor.',
  ('Mangekyō Sharingan', 3, 'Kamui Eye', 'Immune to Genjutsu. Once per form, the first Secret Technique aimed at you is warped away (no Dodge needed).',
   'Kamui Warp', 'G', 3, '+7 damage and remove the opponent\'s Armor and Charge.', 'Kamui: Distortion', '26 damage that ignores Armor and Weaken. You take Recoil 3.'))
k('kakashi_dms', "Obito's Gift", 'Immune to Genjutsu. Copy Ninja: the first time the opponent wins with their Special Jutsu, it becomes a second Special Jutsu for you.',
  'Kamui Raikiri', 'A', 3, '+9 damage. Ignores Armor and Weaken.',
  'Kamui: Space-Time Flicker', '28 damage + Lock Grab.',
  ("Perfect Susano'o", 3, 'Two Kamui', 'Armor 3 every turn. Immune to Genjutsu, Stagger and Paralyze.',
   'Kamui Shuriken', 'C', 3, '+10 damage and Stagger.', "Susano'o: Kamui Shuriken Storm", '34 damage that ignores Armor.'))
k('sai', 'Root Agent', 'Your Chakra is hidden from the opponent.',
  'Super Beast Scroll: Ink Lions', 'G', 2, '+5 damage and Lock Counter.',
  'Super Beast Scroll: Ink Birds', '18 damage + Stagger.')
k('yamato', 'Tailed Beast Suppression', 'Your wins deal +4 against a transformed or Chakra Charged opponent.',
  'Wood Style: Four Pillar Prison', 'G', 2, '+4 damage, Paralyze and Lock Attack.',
  'Wood Style: Great Forest', '20 damage. If the opponent is transformed, their form ends now.')

# ---------------- Team 8 / 10 / Guy ----------------
k('hinata_p1', 'Byakugan', 'You can see whether the opponent can use their Special Jutsu this turn. Your Grab wins deal +1.',
  'Gentle Fist', 'G', 2, '+3 damage and Drain 1.',
  'Eight Trigrams: Protection Palm', '12 damage. You gain Armor 4 next turn.')
k('hinata_ship', 'Byakugan', 'Your Grab wins deal +1. Every Grab win also Drains 1.',
  'Eight Trigrams: Vacuum Palm', 'C', 2, '+5 damage and Drain 1.',
  'Protection of the Eight Trigrams Sixty-Four Palms', '18 damage + Drain 2.',
  ('Gentle Step Twin Lion Fists', 3, 'Twin Lions', 'Every win Drains 1 and Heals 2.',
   'Twin Lion Strike', 'G', 2, '+6 damage and Drain 2.', 'Twin Lion Crushing Fist', '24 damage + Drain 3 + Paralyze.'))
k('neji_p1', 'Byakugan', 'You take no damage from Attack clashes.',
  'Eight Trigrams Sixty-Four Palms', 'G', 2, '+5 damage, Drain 2 and Paralyze.',
  'Eight Trigrams Palm Rotation', '16 damage + Stagger. You gain Armor 4 next turn.')
k('neji_ship', 'Byakugan', 'You take no damage from Attack clashes. Every Grab win Drains 1.',
  'Eight Trigrams Air Palm', 'C', 2, '+6 damage.',
  'Eight Trigrams One Hundred Twenty-Eight Palms', '22 damage + Drain 3 + Paralyze.')
k('lee_p1', 'Splendid Taijutsu', "You can't be Drained. Your Attack wins deal +2.",
  'Leaf Hurricane', 'A', 1, '+3 damage.',
  'Front Lotus', '17 damage.',
  ('Eight Inner Gates (Fifth Gate)', 5, 'Gates Open', 'Your wins deal +2. You take Recoil 2 at the end of every turn.',
   'Primary Lotus Combo', 'G', 1, '+5 damage.', 'Hidden Lotus', '26 damage. You take Recoil 4.'))
k('lee_ship', 'Splendid Taijutsu', "You can't be Drained. Your Attack wins deal +2.",
  'Leaf Gale Combo', 'A', 1, '+4 damage. If you won last turn, +3 more.',
  'Drunken Fist', '19 damage + Stagger.',
  ('Eight Inner Gates (Sixth Gate)', 5, 'Gate of View', 'Your wins deal +3. You take Recoil 2 at the end of every turn.',
   'Ura Renge', 'G', 1, '+6 damage.', 'Morning Peacock', '30 damage + Burn 2 (2 turns). You take Recoil 4.'))
k('guy', 'Sensei of Youth', "You can't be Drained. Your Attack wins deal +2. When you lose, Gain 1 extra.",
  'Dynamic Entry', 'A', 1, '+5 damage. Ignores Armor.',
  'Morning Peacock', '24 damage + Burn 2 (2 turns).',
  ('Eight Gates: Gate of Death', 8, 'Gate of Death', 'Lasts 3 turns, not 4. Immune to everything but damage. Your wins deal +4. When the form ends, you drop to 1 HP.',
   'Daytime Tiger', 'A', 1, '+10 damage. Ignores Armor and Weaken.', 'Night Guy', '50 damage that ignores Armor and Weaken. Ends the form immediately.'))
k('tenten_p1', 'Weapon Mistress', 'If your win doesn\'t use your Special Jutsu, deal +1 (thrown weapons).',
  'Rising Twin Dragons', 'C', 2, '+5 damage.',
  'Twin Rising Dragons Barrage', '15 damage + Burn 2 (1 turn).')
k('tenten_ship', 'Weapon Mistress', 'If your win doesn\'t use your Special Jutsu, deal +1. Your Counter wins deal +1 more.',
  'Bashōsen Gale', 'C', 2, '+6 damage and Burn 2 (2 turns).',
  'Sealed Treasure: Kohaku Gourd', '20 damage + Lock Attack.')
k('kiba_p1', 'Akamaru Partner', 'Your Attack wins hit again for +2 (Akamaru follows up).',
  'Fang Over Fang', 'A', 2, '+5 damage.',
  'Passing Fang', '15 damage + Stagger.')
k('kiba_ship', 'Akamaru Partner', 'Your Attack wins hit again for +2 (Akamaru follows up).',
  'Fang Over Fang', 'A', 2, '+7 damage.',
  'Dynamic Marking', '14 damage. For the rest of the battle your Attack wins deal +2 more.',
  ('Man Beast Clone: Two-Headed Wolf', 3, 'Two-Headed Wolf', 'Your Attack wins hit again for +4.',
   'Fang Wolf Fang', 'A', 2, '+8 damage.', 'Tail Chasing Fang Wolf Fang', '28 damage + Stagger.'))
k('shino_p1', 'Kikaichu Host', 'Every win Drains 1. You can\'t be Drained.',
  'Parasitic Bug Swarm', 'G', 2, '+3 damage and Poison 2 (2 turns).',
  'Insect Sphere', '14 damage + Drain 3.')
k('shino_ship', 'Kikaichu Host', 'Every win Drains 1. You can\'t be Drained.',
  'Insect Clone Ambush', 'C', 2, '+4 damage and Poison 2 (2 turns).',
  'Secret Technique: Insect Jar', '18 damage + Drain 4 + Paralyze.')
k('shikamaru_p1', '200 IQ', 'Your Lock and Paralyze effects last 1 extra turn.',
  'Shadow Possession', 'G', 2, '+2 damage and Lock the basic action the opponent chose this turn.',
  'Shadow Neck Bind', '13 damage + Lock Attack + Lock Counter.')
k('shikamaru_ship', '200 IQ', 'Your Lock and Paralyze effects last 1 extra turn. If the opponent is Locked, your wins deal +2.',
  'Shadow Sewing', 'G', 2, '+5 damage and Lock the basic action the opponent chose this turn.',
  'Shadow Imitation: Checkmate', '18 damage + Paralyze + Lock Attack + Lock Grab.')
k('choji_p1', 'Akimichi Appetite', 'Heal 2 whenever you win with Grab.',
  'Human Boulder', 'A', 2, '+6 damage. You gain Armor 2 next turn.',
  'Super Expansion Slam', '16 damage + Stagger.',
  ('Three Colored Pills (Curry Pill)', 4, 'Red Pill', 'Your wins deal +2. You take Recoil 2 at the end of every turn.',
   'Spiked Human Boulder', 'A', 2, '+7 damage and Armor 3 next turn.', 'Super Expansion Iron Fist', '26 damage. You take Recoil 3.'))
k('choji_ship', 'Akimichi Appetite', 'Heal 2 whenever you win with Grab.',
  'Super Expansion Grab', 'G', 2, '+6 damage and Heal 3.',
  'Super Expansion Palm Press', '20 damage + Paralyze.',
  ('Butterfly Mode', 5, 'Chakra Wings', 'Your wins deal +3. You take Recoil 2 at the end of every turn.',
   'Butterfly Punch', 'A', 2, '+8 damage.', 'Butterfly Bullet Bombing', '34 damage. You take Recoil 4.'))
k('ino_p1', 'Yamanaka Mind Clan', 'When you beat the opponent\'s Special Jutsu, they are Staggered for 2 turns.',
  'Mind Transfer', 'G', 2, '+1 damage and Stagger.',
  'Mind Body Switch', '10 damage + Lock Attack + Lock Grab (they can only Counter next turn).')
k('ino_ship', 'Yamanaka Mind Clan', 'Your Genjutsu and Stagger effects last 1 extra turn.',
  'Mind Destruction', 'G', 2, '+3 damage and Genjutsu.',
  'Mind Transmission: Mind Body Disturbance', '14 damage + Genjutsu (2 turns).')
k('kurenai', 'Genjutsu Mistress', 'Your Genjutsu effects last 1 extra turn. Your wins deal +2 against a Genjutsu\'d opponent.',
  'Tree Binding Death', 'C', 2, '+4 damage and Genjutsu.',
  'Demonic Illusion: Hell Viewing', '16 damage + Genjutsu (2 turns) + Weaken 3.')
k('asuma', 'Chakra Blades', 'Your Attack wins deal +2. Your Grab wins Burn 1 (2 turns).',
  'Flying Swallow', 'A', 2, '+7 damage. Ignores Armor.',
  'Fire Style: Burning Ash', '20 damage + Burn 3 (2 turns).')

# ---------------- Sand ----------------
k('gaara_p1', 'Shield of Sand', 'Armor 2 every turn.',
  'Sand Coffin', 'G', 2, '+5 damage and Lock Counter.',
  'Sand Burial', '18 damage + Paralyze.',
  ('Partial Shukaku', 4, 'Sand Spirit Rage', 'Armor 2 every turn. Your wins deal +2. Each turn, 25% chance you lose control and choose a random basic action.',
   'Wind Style: Infinite Sand Cyclone', 'A', 2, '+6 damage.', 'Drilling Air Bullet', '26 damage + Stagger.'))
k('gaara_ship', 'Shield of Sand', 'Armor 3 every turn.',
  'Sand Waterfall Imperial Funeral', 'G', 3, '+8 damage and Paralyze.',
  'Sand Waterfall Funeral', '24 damage + Lock Attack.')
k('temari_p1', 'Gale Mastery', 'Your Counter wins deal +2.',
  'Wind Scythe Jutsu', 'C', 2, '+5 damage.',
  'Summoning: Blade Dance', '17 damage + Weaken 3.')
k('temari_ship', 'Gale Mastery', 'Your Counter wins deal +2. You take no damage from Attack clashes.',
  'Great Sickle Weasel', 'C', 2, '+6 damage and Stagger.',
  'Summoning: Kamatari Tornado', '21 damage + Weaken 3.')
k('kankuro_p1', 'Puppet Master', 'When you lose, the attacker is Poisoned 1 (1 turn) (Crow\'s hidden blades).',
  'Black Secret Technique: Iron Maiden', 'G', 2, '+4 damage and Poison 2 (2 turns).',
  'Crow and Black Ant Combo', '15 damage + Poison 2 (2 turns).')
k('kankuro_ship', 'Puppet Master', 'When you lose, the attacker is Poisoned 1 (1 turn).',
  'Salamander Shield', 'C', 2, '+3 damage. You gain Armor 4 next turn.',
  'Black Secret Technique: Machine of One Thousand Machines', '20 damage + Poison 3 (2 turns).')
k('chiyo', 'Puppet Master', 'When you lose, the attacker is Poisoned 1 (1 turn).',
  'Chikamatsu Collection', 'C', 2, '+4 damage and Poison 2 (2 turns).',
  'White Secret Technique: Ten Puppet Collection', '18 damage + Poison 3 (2 turns). Heal 4.')
k('rasa', 'Gold Dust', 'Every Grab win also Weakens 2.',
  'Gold Dust Wave', 'G', 2, '+6 damage and Lock Counter.',
  'Gold Dust Avalanche', '22 damage + Paralyze.')

# ---------------- Sound / Orochimaru ----------------
k('orochimaru_p1', 'Body Shedding', 'Once per battle, a hit that would KO you leaves you at 15 HP instead.',
  'Striking Shadow Snakes', 'G', 2, '+5 damage and Poison 2 (2 turns).',
  'Kusanagi Sword Thrust', '22 damage that ignores Armor.',
  ('Eight Branches Technique', 3, 'Yamata no Orochi', 'Heal 3 at the end of every turn. Every win Poisons 1 (2 turns).',
   'Eight-Headed Bite', 'G', 3, '+8 damage and Poison 3 (2 turns).', 'Sword of Totsuka (Stolen)', '28 damage + Genjutsu.'))
k('orochimaru_ship', 'Body Shedding', 'Once per battle, a hit that would KO you leaves you at 20 HP instead.',
  'Hidden Shadow Snake Hands', 'G', 2, '+6 damage and Poison 2 (2 turns).',
  'Summoning: Manda', '24 damage + Poison 3 (2 turns).',
  ('Eight Branches Technique', 3, 'Yamata no Orochi', 'Heal 3 at the end of every turn. Every win Poisons 1 (2 turns).',
   'Eight-Headed Bite', 'G', 3, '+9 damage and Poison 3 (2 turns).', 'Kusanagi Eight-Fold Strike', '30 damage that ignores Armor.'))
k('kabuto_p1', 'Medical Spy', 'Heal 2 at the end of every turn.',
  'Chakra Scalpel', 'G', 2, '+4 damage and Weaken 3.',
  'Dead Soul Technique', '15 damage + Heal 8.')
k('kabuto_sage', 'White Snake Sage', 'Heal 3 at the end of every turn. Immune to Genjutsu.',
  'Inorganic Animation', 'C', 2, '+7 damage and Lock Attack.',
  'Izanami', 'The opponent is trapped in a loop: 20 damage + Genjutsu (2 turns) + Lock the action they chose this turn.',
  ('Dragon Sage Mode', 3, 'Snake Dragon', 'Heal 3 at the end of every turn. Every win Poisons 2 (1 turn).',
   'Sage Art: White Rage', 'C', 3, '+8 damage and Paralyze.', 'Sage Art: Snake Dragon', '30 damage + Poison 3 (2 turns).'))
k('jirobo', 'Chakra Eater', 'Every Grab win Drains 1 and you Gain 1.',
  'Earth Style: Barrier Dome', 'G', 2, '+3 damage, Drain 2 and Gain 2.',
  'Arhat Fist', '17 damage + Stagger.',
  ('Curse Mark (Level 2)', 3, 'Cursed Bulk', 'Your wins deal +2. You gain Armor 2 every turn.',
   'Curse Mark Earth Dome', 'G', 2, '+5 damage, Drain 2 and Gain 2.', 'Arhat Fist Rampage', '24 damage + Stagger.'))
k('kidomaru', 'Six Arms', 'Your Counter wins hit twice: +2 damage.',
  'Spider Sticky Gold', 'C', 2, '+5 damage.',
  'Spider War Bow: Terrible Split', '19 damage that ignores Armor.',
  ('Curse Mark (Level 2)', 3, 'Third Eye', 'Your Counter wins hit twice: +3 damage. You see the opponent\'s Chakra exactly and whether they can Dodge.',
   'Golden Arrow Volley', 'C', 2, '+6 damage.', 'Cursed War Bow', '25 damage that ignores Armor.'))
k('sakon_ukon', 'Twin Demons', 'Your wins deal +1. Once per battle when you would be KO\'d, Ukon separates: survive at 10 HP.',
  'Tarenken', 'A', 2, '+5 damage.',
  'Parasite Demon Body', '16 damage + Poison 2 (3 turns).',
  ('Curse Mark (Level 2)', 3, 'Rashōmon Twins', 'Your wins deal +2. You gain Armor 3 every turn.',
   'Multiple Tarenken', 'A', 2, '+6 damage.', 'Summoning: Rashōmon Smash', '24 damage + Stagger.'))
k('tayuya', 'Demon Flute', 'Your Genjutsu also Paralyzes.',
  'Demon Flute: Chains of Fantasia', 'C', 2, '+3 damage and Genjutsu.',
  'Summoning: Doki', '16 damage + Weaken 3.',
  ('Curse Mark (Level 2)', 3, 'Cursed Melody', 'Your Genjutsu also Paralyzes and lasts 1 extra turn.',
   'Demon Flute: Phantom Sound Chains', 'C', 2, '+5 damage and Genjutsu.', 'Doki Soul Feast', '22 damage + Drain 3.'))
k('kimimaro', 'Dead Bone Pulse', 'Armor 2 every turn. Your Attack wins ignore Armor.',
  'Dance of the Willow', 'A', 2, '+6 damage.',
  'Dance of the Clematis: Flower', '22 damage that ignores Armor.',
  ('Curse Mark (Level 2)', 3, 'Bone Dancer', 'Armor 3 every turn. Your Attack wins ignore Armor and deal +2.',
   'Dance of the Clematis: Vine', 'G', 2, '+7 damage and Lock Attack.', 'Dance of the Seedling Fern', '32 damage + Paralyze.'))
k('anko', 'Snake Mistress', 'Every Grab win Poisons 1 (2 turns).',
  'Striking Shadow Snakes', 'G', 2, '+4 damage and Poison 2 (2 turns).',
  'Twin Snakes Mutual Death', '22 damage. You take Recoil 6.',
  ('Curse Mark of Heaven', 3, 'Cursed Venom', 'Every win Poisons 1 (2 turns). Your wins deal +2.',
   'Many Hidden Shadow Snake Hands', 'G', 2, '+6 damage and Poison 2 (2 turns).', 'Cursed Snake Fang', '24 damage + Poison 3 (2 turns).'))

# ---------------- Mist / Wave ----------------
k('zabuza', 'Silent Killing', 'Your first win of the battle deals +8. Your Attack wins deal +1.',
  'Hidden Mist Decapitation', 'A', 2, '+7 damage. Ignores Armor.',
  'Water Style: Water Dragon Bullet', '22 damage + Stagger.')
k('haku', 'Ice Mirrors', 'Each turn you win, your next loss deals 2 less to you (mirror flicker, max -6).',
  'Thousand Needles of Death', 'C', 2, '+4 damage and Frozen 2 (2 turns).',
  'Demonic Ice Mirrors', '18 damage + Frozen 3 (2 turns).')
k('mei', 'Two Kekkei Genkai', 'Your Burns and Poisons deal +1 each turn.',
  'Lava Style: Melting Apparition', 'A', 2, '+4 damage and Burn 3 (2 turns).',
  'Boil Style: Solid Fog', '20 damage + Poison 4 (2 turns).')
k('chojuro', 'Twin Blades', 'Your Attack wins hit twice: +2 damage.',
  'Hiramekarei Unleashing', 'A', 2, '+6 damage. You gain Armor 2 next turn.',
  'Hiramekarei: Chakra Hammer', '20 damage + Stagger.')
k('ao', 'Byakugan (Stolen)', 'You can see whether the opponent can use their Special Jutsu this turn. Immune to Genjutsu.',
  'Water Style: Raging Waves', 'C', 2, '+5 damage.',
  'Water Style: Water Shark Bomb', '18 damage + Weaken 3.')
k('gengetsu', 'Hydrification', 'You take 2 less damage from Attack wins.',
  'Boil Style: Steam Danger Mirage', 'C', 2, '+3 damage and Genjutsu.',
  'Water Style: Clam Mirage', '18 damage + Genjutsu (2 turns).')
k('yagura', 'Coral Shell', 'The first time you\'re hit each turn, take 2 less.',
  'Water Mirror Technique', 'C', 2, 'Reflect: +X damage, where X is the opponent\'s ATK.',
  'Coral Palm', '22 damage + Paralyze.',
  ('Three-Tails Isobu', 4, 'Shell Fortress', 'Armor 4 every turn.',
   'Isobu Spin Slam', 'A', 2, '+7 damage.', 'Isobu: Tailed Beast Bomb', '30 damage + Lock Counter.'))
k('suigetsu', 'Hydrification', 'You take 2 less damage from Attack wins.',
  'Great Water Arm', 'A', 2, '+6 damage.',
  'Executioner\'s Blade Cleave', '18 damage that ignores Armor.')

# ---------------- Akatsuki ----------------
k('obito_tobi', 'Kamui Intangibility', 'You take no damage from Attack clashes. Whenever you tie, Gain 1.',
  'Kamui Phase', 'C', 2, '+3 damage. If it loses, take no damage instead.',
  'Kamui Absorption', '16 damage + Drain 2.')
k('obito_masked', 'Kamui Intangibility', 'You take no damage from Attack clashes. Whenever you tie, Gain 1. Immune to Genjutsu.',
  'Kamui Phase Strike', 'C', 3, '+6 damage. If it loses, take no damage instead.',
  'Wood Style: Cutting Technique', '24 damage + Lock Grab.')
k('zetsu_white', 'Spore Spy', 'Every win also Drains 1. Your Chakra is hidden.',
  'Spore Technique', 'G', 2, '+2 damage, Drain 2 and Gain 1.',
  'White Zetsu Army Pile-On', '12 damage + Drain 3.')
k('zetsu_black', 'Ground Merge', 'The first hit you take in the battle deals 0 damage.',
  'Ambush from Below', 'G', 2, '+4 damage. You gain Armor 3 next turn.',
  'Possession', '12 damage + Genjutsu + Lock Attack.')
k('kisame', 'Samehada', 'Every Attack win Drains 1 and you Gain 1.',
  'Water Style: Shark Bomb', 'A', 2, '+6 damage and Drain 1.',
  'Water Prison Shark Dance', '24 damage + Drain 4 + Paralyze.',
  ('Samehada Fusion', 3, 'Shark Skin', 'Heal 3 at the end of every turn. Every win Drains 1 and you Gain 1.',
   'Thousand Feeding Sharks', 'A', 2, '+8 damage and Drain 2.', 'Great Shark Feast', '30 damage + Drain 4. Heal 6.'))
k('itachi', "Itachi's Genius", 'Immune to Genjutsu. Your Genjutsu lasts 1 extra turn.',
  'Tsukuyomi', 'C', 3, '+5 damage and Genjutsu.',
  'Amaterasu', '20 damage + Burn 4 (2 turns).',
  ("Susano'o", 3, 'Yata Mirror', 'Armor 5 every turn. Immune to Genjutsu.',
   'Totsuka Blade', 'G', 3, '+8 damage, Stagger and Lock Attack.', 'Sword of Totsuka: Sealing', '30 damage + Genjutsu (2 turns) + Drain 3.'))
k('deidara', 'Art Is an Explosion', 'Your wins deal +1. Your Counter wins also Burn 1 (2 turns).',
  'C2 Dragon', 'C', 2, '+5 damage and Burn 2 (1 turn).',
  'C4 Karura', '24 damage that ignores Armor and Weaken.')
k('hidan', 'Jashinist Immortality', "Burn and Poison can't KO you. Once per battle, a hit that would KO you leaves you at 20 HP.",
  'Scythe Blood Grab', 'G', 2, '+5 damage. Your next Secret Technique deals +4.',
  'Ritual: Death Possession Blood', '22 damage. You take Recoil 4.',
  ('Death Possession Blood', 3, 'Cursed Ritual', 'Whenever you take damage from a loss, the opponent takes half of it (rounded down).',
   'Sacrificial Stab', 'A', 2, '+6 damage. You take Recoil 3, and the opponent takes it too.', 'Ritual Heart Pierce', '32 damage. You take Recoil 6.'))
k('kakuzu', 'Five Hearts', 'Once per battle, a hit that would KO you leaves you at 25 HP instead. Every win deals +1.',
  'Earth Style: Earth Spear', 'C', 2, '+4 damage. You gain Armor 4 next turn.',
  'Fire Style: Searing Migraine', '24 damage + Burn 3 (2 turns).',
  ('Earth Grudge Fear Masks', 3, 'Five Masks', 'Every win deals +2. Your Attack wins Burn 1 and your Counter wins Paralyze.',
   'Pressure Damage', 'A', 3, '+9 damage + Burn 2 (2 turns).', 'Combination: Wind & Fire Pressure Damage', '32 damage + Burn 3 (2 turns).'))
k('sasori', 'Human Puppet', 'Immune to Poison and Genjutsu. When you lose, the attacker is Poisoned 1 (2 turns).',
  'Iron Sand: Gathering Assault', 'G', 2, '+5 damage and Poison 2 (2 turns).',
  'Puppet Technique: Third Kazekage', '20 damage + Poison 3 (2 turns).',
  ('Human Puppet Body', 3, 'Core Only', 'Immune to Poison and Genjutsu. Armor 2 every turn. Every win Poisons 1 (2 turns).',
   'Iron Sand: Drizzle', 'C', 2, '+6 damage and Poison 3 (2 turns).', 'Red Secret Technique: Performance of a Hundred Puppets', '30 damage + Poison 4 (2 turns).'))
k('konan', 'Paper Body', 'You take 2 less damage from Grab wins.',
  'Paper Shuriken', 'C', 2, '+5 damage.',
  'Paper Ocean', '20 damage + Lock Attack.',
  ('Paper Angel', 3, 'Angel Wings', 'You take 2 less damage from all wins.',
   'Dance of the Shikigami', 'C', 2, '+6 damage.', 'Six Hundred Billion Exploding Tags', '36 damage. You take Recoil 6.'))
k('nagato_pain', 'Rinnegan', 'Immune to Genjutsu. Whenever you lose to a Special Jutsu, Gain 2 (Preta Path absorbs).',
  'Deva Path: Banshō Ten\'in', 'G', 2, '+5 damage and Lock Counter.',
  'Shinra Tensei', '28 damage that ignores Armor.')
k('nagato_reanimated', 'Reanimated Body', 'Immune to Poison and Genjutsu. Heal 2 at the end of every turn.',
  'Human Path: Soul Rip', 'G', 3, '+6 damage and Drain 3.',
  'Summoning: Gedo Statue', '26 damage + Drain 3 + Paralyze.')

# ---------------- Taka ----------------
k('karin', 'Kagura Sensing', 'You can see the opponent\'s exact Chakra and whether they can use their Special Jutsu.',
  'Adamantine Sealing Chains', 'G', 2, '+3 damage and Lock Attack.',
  'Healing Bite', '10 damage. Heal 12.')
k('jugo', 'Berserker', 'Your wins deal +3 while you are below 50% HP.',
  'Cursed Arm Cannon', 'A', 2, '+6 damage.',
  'Sage Art: Chakra Blast', '22 damage + Stagger.',
  ('Sage Transformation', 3, 'Natural Energy Body', 'Your wins deal +3. Heal 2 at the end of every turn.',
   'Sage Art: Pile Hammer', 'A', 2, '+8 damage.', 'Sage Art: Multiple Jet Burst', '30 damage. You take Recoil 3.'))

# ---------------- Kage / Legends ----------------
k('hashirama', 'Hashirama Cells', 'Heal 3 at the end of every turn.',
  'Wood Style: Deep Forest Emergence', 'G', 2, '+6 damage and Paralyze.',
  'Wood Style: Wood Golem', '26 damage + Lock Attack.',
  ('Sage Mode', 3, 'Sage of the Forest', 'Heal 4 at the end of every turn. Immune to Genjutsu.',
   'Sage Art: Gate of the Great God', 'G', 3, '+9 damage and Paralyze.', 'True Several Thousand Hands', '36 damage + Stagger.'))
k('tobirama', 'Sensory Genius', 'You can see whether the opponent can use their Special Jutsu. When you win with Counter, Gain 1 extra.',
  'Flying Thunder God Slash', 'C', 2, '+7 damage.',
  'Water Style: Water Formation Wall', '22 damage. You gain Armor 4 next turn.')
k('hiruzen', 'The Professor', 'Your Special Jutsu costs 1 less (min 1). Your wins deal +1 against a Special Jutsu.',
  'Shadow Shuriken Technique', 'C', 2, '+6 damage.',
  'Reaper Death Seal', '28 damage + Lock Attack + Lock Grab. You take Recoil 8.')
k('minato', 'Flying Thunder God', 'Whenever you tie, your next win deals +3. You can\'t be Locked.',
  'Rasengan', 'A', 2, '+7 damage.',
  'Flying Thunder God: Second Step', '24 damage that ignores Armor and Weaken.',
  ('Nine-Tails Chakra Mode', 3, 'Yin Kurama', 'Whenever you tie, your next win deals +4. Heal 2 at the end of every turn.',
   'Flying Raijin Rasengan', 'C', 3, '+9 damage.', 'Yang Kurama: Tailed Beast Bomb', '32 damage + Burn 2 (2 turns).'))
k('tsunade', 'Legendary Medic', 'Heal 2 at the end of every turn. Heal 3 more whenever you win with Attack.',
  'Strength of a Hundred Kick', 'A', 2, '+8 damage and Stagger.',
  'Summoning: Katsuyu', '22 damage + Heal 10.',
  ('Strength of a Hundred Seal', 3, 'Creation Rebirth', 'Heal 6 at the end of every turn.',
   'Heaven Kick of Pain', 'A', 2, '+9 damage.', 'Byakugō Haymaker', '30 damage + Heal 6.'))
k('jiraiya', 'Super Pervert Spy', 'You can see whether the opponent can use their Special Jutsu. Every win deals +1.',
  'Toad Oil Flame Bullet', 'A', 2, '+5 damage and Burn 2 (2 turns).',
  'Summoning: Gamabunta', '24 damage + Stagger.',
  ('Sage Mode', 3, 'Toad Sage', 'Every win deals +2. Immune to Genjutsu.',
   'Sage Art: Goemon', 'A', 3, '+8 damage and Burn 3 (2 turns).', 'Demonic Illusion: Gamarinsho', '30 damage + Genjutsu (2 turns).'))
k('raikage_a', 'Lightning Release Armor', 'Armor 2 every turn. Your Attack wins ignore Armor.',
  'Lariat', 'A', 2, '+8 damage. Ignores Armor.',
  'Double Lariat', '24 damage + Paralyze.')
k('killer_bee', 'Perfect Jinchuriki', 'Heal 2 at the end of every turn. Immune to Genjutsu.',
  'Lariat (Ink Style)', 'A', 2, '+6 damage and Weaken 2.',
  'Eight Swords Dance', '24 damage that ignores Armor.',
  ('Eight-Tails Full Form', 4, 'Gyuki', 'Heal 3 at the end of every turn. Immune to Genjutsu. Armor 2 every turn.',
   'Tentacle Lariat', 'A', 3, '+8 damage and Stagger.', 'Gyuki: Tailed Beast Bomb', '32 damage + Lock Counter.'))
k('darui', 'Black Lightning', 'Every Counter win also Paralyzes.',
  'Storm Release: Laser Circus', 'C', 2, '+5 damage. Ignores Armor.',
  'Black Lightning Panther', '22 damage + Paralyze.')
k('karui', 'Hot-Blooded', 'Your wins deal +3 while you are below 50% HP.',
  'Hot Pursuit Slash', 'A', 2, '+5 damage.',
  'Raging Fist Barrage', '17 damage + Stagger.')
k('onoki', 'Levitation', 'You take no damage from Attack clashes. You take 2 less damage from Grab wins.',
  'Earth Style: Light Weight Rock', 'G', 2, '+5 damage. Your next win deals +3.',
  'Dust Release: Detachment of the Primitive World', '30 damage that ignores Armor and Weaken. You take Recoil 4.')
k('kurotsuchi', 'Quick-Setting Lime', 'Your Lock effects last 1 extra turn.',
  'Lava Style: Quicklime Congealing', 'G', 2, '+4 damage and Lock Attack.',
  'Lava Style: Lava Dragon', '20 damage + Burn 3 (2 turns).')
k('akatsuchi', 'Rock-Solid', 'Armor 3 every turn.',
  'Earth Style: Rock Golem', 'A', 2, '+5 damage. You gain Armor 3 next turn.',
  'Stone Golem Smash', '18 damage + Stagger.')
k('mu', 'Invisibility', 'Your Chakra is hidden from the opponent. You take no damage from Attack clashes.',
  'Dust Release: Detachment Cube', 'C', 3, '+7 damage. Ignores Armor.',
  'Dust Release: Primitive World', '26 damage that ignores Armor and Weaken.')
k('danzo', 'Izanagi', 'Twice per battle, a hit that would KO you leaves you at 15 HP instead.',
  'Wind Style: Vacuum Bullet', 'A', 2, '+6 damage.',
  'Reverse Four Symbols Sealing', '28 damage. You take Recoil 8.')
k('hanzo', 'Poison Sac', 'Immune to Poison. Every win Poisons 1 (2 turns).',
  'Salamander Venom Kick', 'A', 2, '+4 damage and Poison 3 (2 turns).',
  'Summoning: Ibuse', '20 damage + Poison 4 (2 turns).')
k('mifune', 'Iai Master', 'Your Counter wins deal +3.',
  'Iai Draw', 'C', 2, '+7 damage. Ignores Armor.',
  'Iai: Swallow-Tail Slash', '22 damage + Stagger.')
k('kushina', 'Sealing Chains', 'Your wins deal +4 against a transformed or Chakra Charged opponent.',
  'Adamantine Sealing Chains', 'G', 2, '+5 damage, Lock Attack and Drain 2.',
  'Chain Barrier', '22 damage. If the opponent is transformed, their form ends now; otherwise Paralyze.')
k('shisui', 'Shisui of the Body Flicker', 'Whenever you tie, your next win deals +3. Immune to Genjutsu.',
  'Body Flicker Strike', 'A', 2, '+7 damage.',
  'Kotoamatsukami', 'Deals 16 damage. For the next 2 turns, the opponent can\'t pick the same action they picked this turn.',
  ("Perfect Susano'o", 3, 'Kotoamatsukami Eye', 'Armor 4 every turn. Immune to Genjutsu.',
   "Susano'o Blade", 'A', 3, '+9 damage.', "Susano'o: Divine Arrows", '32 damage that ignores Armor.'))
k('iruka', 'Protective Instinct', 'You take 2 less damage from your opponent\'s Special Jutsu.',
  'Shuriken Barrage', 'C', 1, '+3 damage.',
  'Shadow Clone Shield', '10 damage. You gain Armor 6 next turn.')
k('konohamaru', 'Will of Fire', 'Your wins deal +2 while you are below 50% HP.',
  'Rasengan', 'A', 2, '+6 damage.',
  'Fire Style: Fire Dragon Rasengan', '18 damage + Burn 2 (2 turns).')
k('shizune', "Tsunade's Apprentice", 'Heal 2 at the end of every turn.',
  'Poison Needle Barrage', 'C', 2, '+3 damage and Poison 3 (2 turns).',
  'Poison Mist', '14 damage + Poison 4 (2 turns).')

# ---------------- Fourth War ----------------
k('obito_war', 'Kamui Intangibility', 'You take no damage from Attack clashes. Whenever you tie, Gain 1. Immune to Genjutsu.',
  'Wood Style: Kamui Phase', 'C', 3, '+7 damage. If it loses, take no damage instead.',
  'Kamui: Gunbai Reflection', 'Reflects: deals damage equal to the opponent\'s last hit on you +16 (max 30).',
  ('Ten Tails Jinchuriki', 4, 'Ten-Tails Vessel', 'Heal 4 at the end of every turn. Immune to Genjutsu, Stagger and Paralyze. Every win Drains 1.',
   'Truth-Seeking Balls', 'C', 3, '+10 damage. Ignores Armor and Weaken.', 'Ten-Tails: Tailed Beast Bomb', '38 damage.'))
k('madara_reanimated', 'Endless Chakra', 'Immune to Poison. Heal 2 and Gain 1 at the end of every turn.',
  'Majestic Destroyer Flame', 'A', 2, '+6 damage and Burn 3 (2 turns).',
  'Wood Style: Wood Dragon', '26 damage + Drain 3.',
  ("Perfect Susano'o", 3, 'Perfect Susano\'o Armor', 'Armor 4 every turn. Immune to Poison and Genjutsu.',
   "Susano'o Sword Slash", 'A', 3, '+10 damage. Ignores Armor.', 'Tengai Shinsei', '38 damage. You take Recoil 4.'))
k('madara_six_paths', 'Rinne-Sharingan', 'Immune to Genjutsu, Stagger and Paralyze. Every win Drains 1.',
  'Limbo: Border Jail', 'C', 3, '+10 damage. Ignores Armor and Weaken.',
  'Infinite Tsukuyomi', '30 damage + Genjutsu (2 turns) + Paralyze.')
k('kaguya', 'Progenitor of Chakra', 'Immune to Genjutsu, Stagger and Paralyze. Every win Drains 1 and you Gain 1.',
  'All-Killing Ash Bones', 'A', 3, '+10 damage. Ignores Armor and Weaken.',
  'Expansive Truth-Seeking Ball', '38 damage + Lock Counter.')

# ---------------- Jinchuriki ----------------
k('fu', 'Lucky Seven', 'You take no damage from Attack clashes. Whenever you win with Counter, Gain 1 extra.',
  'Scale Powder Blinding', 'C', 2, '+4 damage and Weaken 3.',
  'Chomei Wing Rush', '20 damage + Stagger.',
  ('Seven-Tails Chomei', 4, 'Insect Wings', 'You take no damage from Attack clashes. You take 2 less damage from Grab wins.',
   'Scale Powder Storm', 'C', 2, '+6 damage and Weaken 3.', 'Chomei: Tailed Beast Bomb', '30 damage + Stagger.'))
k('utakata', 'Corrosive Bubbles', 'Every Counter win also Weakens 2.',
  'Soap Bubble Ninjutsu', 'C', 2, '+5 damage and Poison 2 (2 turns).',
  'Bubble Explosion', '22 damage + Weaken 4.',
  ('Six-Tails Saiken', 4, 'Slug Slime', 'You take 2 less damage from Attack wins. Every win Poisons 1 (2 turns).',
   'Acid Bubble Spray', 'C', 2, '+6 damage and Poison 3 (2 turns).', 'Saiken: Tailed Beast Bomb', '30 damage + Poison 3 (2 turns).'))
k('han', 'Steam Armor', 'When you lose to an Attack, the attacker is Burned 2 (1 turn).',
  'Steam Armored Kick', 'A', 2, '+6 damage and Burn 2 (1 turn).',
  'Steam Imp Rampage', '22 damage + Burn 3 (2 turns).',
  ('Five-Tails Kokuo', 4, 'Steam Horse', 'Armor 3 every turn. Attackers that beat you are Burned 2 (1 turn).',
   'Kokuo Horn Charge', 'A', 2, '+8 damage.', 'Kokuo: Tailed Beast Bomb', '32 damage + Burn 2 (2 turns).'))
k('roshi', 'Volcanic Body', 'Immune to Burn. Every Attack win Burns 1 (2 turns).',
  'Lava Style: Rubber Ball', 'A', 2, '+5 damage and Burn 3 (2 turns).',
  'Lava Release: Lava Chakra Mode', '22 damage + Burn 4 (2 turns).',
  ('Four-Tails Son Goku', 4, 'Lava Monkey', 'Immune to Burn. Armor 2 every turn. Every win Burns 1 (2 turns).',
   'Lava Fist', 'A', 2, '+8 damage and Burn 2 (2 turns).', 'Son Goku: Tailed Beast Bomb', '32 damage + Burn 3 (2 turns).'))
k('yugito', 'Cat Reflexes', 'You take 2 less damage from Attack wins.',
  'Fire Cat Claws', 'A', 2, '+5 damage and Burn 2 (2 turns).',
  'Two-Tails Cloak Pounce', '20 damage + Burn 3 (2 turns).',
  ('Two-Tails Matatabi', 4, 'Ghost Fire Cat', 'You take 2 less damage from Attack wins. Every win Burns 1 (2 turns).',
   'Ghost Fire Fang', 'G', 2, '+7 damage and Burn 3 (1 turn).', 'Matatabi: Tailed Beast Bomb', '30 damage + Burn 3 (2 turns).'))
