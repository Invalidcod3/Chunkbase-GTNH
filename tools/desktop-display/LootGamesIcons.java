import java.awt.Color;
import java.awt.image.BufferedImage;
import java.nio.file.Path;
import javax.imageio.ImageIO;

/** Port of GtnhOverworldStructureType's framed icon constructor (GPL-3.0).
 * Run: java tools/desktop-display/LootGamesIcons.java dist/assets
 */
class LootGamesIcons {
    public static void main(String[] args) throws Exception {
        Path assets=Path.of(args[0]);
        BufferedImage base=ImageIO.read(assets.resolve("lootgames_dungeon.png").toFile());
        String[] names={"lootgames_lava_cave.png","lootgames_river_chamber.png"};
        int[] borders={0xE67532,0x46BBD0};
        for(int i=0;i<names.length;i++) {
            BufferedImage framed=new BufferedImage(base.getWidth()+6,base.getHeight()+6,BufferedImage.TYPE_INT_ARGB);
            var graphics=framed.createGraphics();
            try {
                graphics.setColor(new Color(0x202028));
                graphics.fillRect(0,0,framed.getWidth(),framed.getHeight());
                graphics.setColor(new Color(borders[i]));
                graphics.fillRect(1,1,framed.getWidth()-2,framed.getHeight()-2);
                graphics.setColor(new Color(0x202028));
                graphics.fillRect(3,3,base.getWidth(),base.getHeight());
                graphics.drawImage(base,3,3,null);
            } finally { graphics.dispose(); }
            ImageIO.write(framed,"png",assets.resolve(names[i]).toFile());
        }
    }
}
