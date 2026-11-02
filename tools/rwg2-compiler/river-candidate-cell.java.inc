
    // 0: no raw river; 1: possible river, no search seed >= .35; 3: keep search.
    // Each sorted site-distance is 1/sqrt(2)-Lipschitz on a fixed 5x5 site set.
    // The difference of two order statistics changes by at most 2*radius/sqrt(2).
    // Native cell-window boundaries and any uncertain result retain all work.
    public int mapRiverCandidates(double minX,double minZ,double maxX,double maxZ){
        int left=minX>0D?(int)minX:(int)minX-1,right=maxX>0D?(int)maxX:(int)maxX-1;
        int top=minZ>0D?(int)minZ:(int)minZ-1,bottom=maxZ>0D?(int)maxZ:(int)maxZ-1;
        if(left!=right||top!=bottom)return 3;
        double x=(minX+maxX)*.5D,z=(minZ+maxZ)*.5D;
        /* NATIVE_DISTANCES */
        double dx=maxX-minX,dz=maxZ-minZ;
        double margin=Math.sqrt(dx*dx+dz*dz)/SQRT_2+1e-9D;
        if(second-first-margin>50D/300D)return 0;
        // .66 is deliberately wider than the native .35 strength cutoff (.65).
        return third-first-margin>60D/1250D*.66D?1:3;
    }
