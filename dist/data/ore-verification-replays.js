// GTNH 2.9.2 fixed first-chunk replays in artifacts/dimension-ore-audit.json
// and artifacts/twilight-ore-issue-1-trace.txt. The Twilight trace ends after
// two attempts: omit its unresolved trial, which is not a no-generation result.
export const replaySeed = '3310148732949477122';
export const replayCounts = {
  '0/-8088/1800': {"ore.mix.redstone": 24,"ore.mix.iron": 1},
  '0/7896/-1368': {"ore.mix.gold": 25},
  '0/-4776/-7512': {"ore.mix.gold": 3,"ore.mix.soapstone": 22},
  '0/1080/-1128': {"ore.mix.gold": 24,"NoOresInVein": 1},
  '0/-4728/-3864': {"ore.mix.gold": 11,"ore.mix.cassiterite": 14},
  '0/6744/-7992': {"ore.mix.garnettin": 22,"ore.mix.salts": 3},
  '0/-6696/3240': {"ore.mix.copper": 6,"ore.mix.mineralsand": 19},
  '0/-2760/648': {"ore.mix.mineralsand": 7,"ore.mix.kaolinitezeolite": 18},
  '0/4392/4008': {"ore.mix.copper": 24,"ore.mix.apatite": 1},
  '0/-6504/7128': {"ore.mix.apatite": 25},
  '0/1800/6456': {"ore.mix.manganese": 24,"ore.mix.iron": 1},
  '0/-8520/6504': {"ore.mix.garnettin": 5,"ore.mix.mineralsand": 20},
  '-1/-8088/1800': {"ore.mix.iron": 25},
  '-1/7896/-1368': {"ore.mix.redstone": 23,"ore.mix.manganese": 2},
  '-1/-4776/-7512': {"ore.mix.beryllium": 24,"ore.mix.tetrahedrite": 1},
  '-1/1080/-1128': {"ore.mix.iron": 24,"ore.mix.sulfur": 1},
  '-1/-4728/-3864': {"ore.mix.sulfur": 23,"ore.mix.netherquartz": 2},
  '-1/6744/-7992': {"ore.mix.sulfur": 23,"ore.mix.tetrahedrite": 2},
  '-1/-6696/3240': {"ore.mix.sulfur": 6,"ore.mix.netherquartz": 2,"ore.mix.redstone": 15,"ore.mix.manganese": 2},
  '-1/-2760/648': {"ore.mix.redstone": 16,"ore.mix.iron": 9},
  '-1/4392/4008': {"ore.mix.beryllium": 13,"ore.mix.netherquartz": 12},
  '-1/-6504/7128': {"ore.mix.beryllium": 18,"ore.mix.netherquartz": 1,"ore.mix.quartz": 5,"ore.mix.sulfur": 1},
  '-1/1800/6456': {"ore.mix.saltpeterelectrotine": 12,"ore.mix.copper": 1,"ore.mix.tetrahedrite": 12},
  '-1/-8520/6504': {"ore.mix.sulfur": 24,"ore.mix.tetrahedrite": 1},
  '7/-24/120': {"ore.mix.tfgalena": 21,"ore.mix.olivine": 3},
};
