// npm run play -- "?house" run=scripts/runs/house.js   The house look test from a command: each way of showing the house from where it is judged, and what the lab made of the pictures. Pictures in scratch/shots/house_*.jpg. ("&standins" in the switches fills in, with pictures made in code, any picture that is not in the folder.)
document.getElementById('house-pictures').style.display = 'none';
g.names(true);

// The road, from the driver's seat: coming up to each near house in turn.
g.mode('road');
g.place(0, 52, 0);
go(0.3);
await shot('house_1_drive_to_generated');
g.place(0, 10, 0);
go(0.3);
await shot('house_2_drive_to_shell');
g.place(0, -28, 0);
go(0.3);
await shot('house_3_drive_to_cutout');

// Each from the side it was drawn from, then from where a flat picture gives itself away.
g.view([-6, 1.9, 42, 16, 2.6, 26]);
await shot('house_4_generated_front');
g.view([32.1, 1.9, 15.9, 16, 2.6, 26]);
await shot('house_5_generated_back');
g.view([-5, 1.9, -2, 14.5, 2.4, -16]);
await shot('house_6_shell_front');
g.view([28.9, 1.9, -25.0, 14.5, 2.4, -16]);
await shot('house_7_shell_back');
g.view([-4, 1.9, -40, 14.5, 2.6, -56]);
await shot('house_8_cutout_front');
g.view([1, 1.9, -72, 14.5, 2.6, -56]);
await shot('house_9_cutout_behind');
g.turning(true);
await shot('house_10_cutout_behind_turning');
g.turning(false);
g.view([0, 2.2, -84, 78, 3, -128]);
await shot('house_11_far_three');
g.view(null);

// The painted scene: the car on the road, then up in the yard by the house, then with the fit's grid.
g.mode('scene');
go(0.3);
await shot('house_12_scene_road');
g.place(3, -15, -90);
go(0.3);
await shot('house_13_scene_yard');
g.grid(true);
await shot('house_14_scene_grid');
g.grid(false);
return g.state();
