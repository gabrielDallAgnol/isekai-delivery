// npm run play -- "?house" run=scripts/runs/house.js   The house look test from a command: each way of showing the house from where it is judged, and what the lab made of the pictures. Pictures in scratch/shots/house_*.jpg. Add "&standins" to the switches to see it with no drawings.
document.getElementById('house-pictures').style.display = 'none';
g.names(true);

// The road, from the driver's seat: coming up to the painted shell, then to the cut-out.
g.mode('road');
g.place(0, 34, 0);
go(0.3);
await shot('house_1_drive_to_shell');
g.place(0, -8, 0);
go(0.3);
await shot('house_2_drive_to_cutout');

// Each from the side it was drawn from, then from where a flat picture gives itself away.
g.view([-5, 1.9, 22, 14.5, 2.4, 8]);
await shot('house_3_shell_front');
g.view([30, 1.9, 22, 14.5, 2.4, 8]);
await shot('house_4_shell_back');
g.view([-4, 1.9, -20, 14.5, 2.6, -36]);
await shot('house_5_cutout_front');
g.view([1, 1.9, -52, 14.5, 2.6, -36]);
await shot('house_6_cutout_behind');
g.turning(true);
await shot('house_7_cutout_behind_turning');
g.turning(false);
g.view([0, 2.2, -70, 78, 3, -108]);
await shot('house_8_far_pair');
g.view(null);

// The painted scene: the car on the road, then up in the yard by the house, then with the fit's grid.
g.mode('scene');
go(0.3);
await shot('house_9_scene_road');
g.place(3, -15, -90);
go(0.3);
await shot('house_10_scene_yard');
g.grid(true);
await shot('house_11_scene_grid');
g.grid(false);
return g.state();
