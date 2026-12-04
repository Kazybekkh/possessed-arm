# SO-101 Simulation Assets Attribution

The URDF and STL files in this directory are taken from:

**Repository:** TheRobotStudio/SO-ARM100  
**Commit:** 141aea7bcac2744d92998e30268c413202a56f96  
**Path:** Simulation/SO101/  
**License:** Apache License 2.0 (see LICENSE file in this directory)

**Files included:**
- `so101_new_calib.urdf`
- `assets/*.stl` (all 13 mesh files referenced by the URDF)

**Modifications:** None. The URDF mesh paths reference `assets/` relative to
the URDF file, which matches the directory layout here. No mesh or joint data
has been altered.

**Copyright:** TheRobotStudio contributors. See the upstream repository and
LICENSE file for the full copyright notice.

This project (Possessed Arm) is separately licensed under MIT. The SO-101
assets carry their original Apache-2.0 license and are not covered by the MIT
license applied to the rest of this repository.
