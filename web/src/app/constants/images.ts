import { Record } from '@prisma/client/runtime/client';
import { StaticImageData } from 'next/image';
import { BiomeType, ObjectType } from 'types/animalGame';

import BirdImage from '@/images/animals/Bird.webp';
import CrocodileImage from '@/images/animals/Crocodile.webp';
import FishImage from '@/images/animals/Fish.png';
import FrogImage from '@/images/animals/Frog.webp';
import LionImage from '@/images/animals/Lion.webp';
import PenguinImage from '@/images/animals/Penguin.webp';
import SheetImage from '@/images/animals/Sheet.png';
import SnakeImage from '@/images/animals/Snake.webp';
import ZebraImage from '@/images/animals/Zebra.webp';
import DesertImage from '@/images/biomes/Desert.webp';
import EmptyImage from '@/images/biomes/Empty.png';
import ForestImage from '@/images/biomes/Forest.webp';
import GrassImage from '@/images/biomes/Grass.webp';
import MountainImage from '@/images/biomes/Mountain.webp';
import SavannaImage from '@/images/biomes/Savanna.webp';
import SnowImage from '@/images/biomes/Snow.webp';
import SwampImage from '@/images/biomes/Swamp.webp';
import WaterImage from '@/images/biomes/Water.webp';

export const BIOME_IMAGES: Record<BiomeType, StaticImageData> = {
  [BiomeType.enum.Water]: WaterImage,
  [BiomeType.enum.Savanna]: SavannaImage,
  [BiomeType.enum.Desert]: DesertImage,
  [BiomeType.enum.Grass]: GrassImage,
  [BiomeType.enum.Swamp]: SwampImage,
  [BiomeType.enum.Mountain]: MountainImage,
  [BiomeType.enum.Snow]: SnowImage,
  [BiomeType.enum.Forest]: ForestImage,
  [BiomeType.enum.Empty]: EmptyImage,
  [BiomeType.enum.Helper1]: EmptyImage,
  [BiomeType.enum.Helper2]: EmptyImage,
  [BiomeType.enum.Helper3]: EmptyImage,
};

export const OBJECT_IMAGES: Record<ObjectType, StaticImageData> = {
  [ObjectType.enum.Frog]: FrogImage,
  [ObjectType.enum.Fish]: FishImage,
  [ObjectType.enum.Bird]: BirdImage,
  [ObjectType.enum.Lion]: LionImage,
  [ObjectType.enum.Snake]: SnakeImage,
  [ObjectType.enum.Penguin]: PenguinImage,
  [ObjectType.enum.Zebra]: ZebraImage,
  [ObjectType.enum.Crocodile]: CrocodileImage,
  [ObjectType.enum.Sheet]: SheetImage,
};
