'use client';

import spline from '@yr/catmull-rom-spline';
import clsx from 'clsx';
import { ALL_ZONES_COUNT, SETS_IN_ZONES } from 'constants/game';
import { isEqual, times } from 'lodash';
import Link from 'next/link';
import {
  FC,
  PointerEvent as ReactPointerEvent,
  TouchEvent as ReactTouchEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { AppKvakJournalUserData } from 'server/appRouter/endpoints';
import z from 'zod';

import styles from './Map.module.scss';

import { Introduction } from '@/app/(pages)/(main)/components/Map/components/Introduction';
import { Dialog } from '@/app/components/Dialog';
import { SettingsDialogContent } from '@/app/components/SettingsDialogContent';
import { Text } from '@/app/components/Text';
import { urls } from '@/app/constants/urls';
import { useDialog } from '@/app/hooks/use-dialog';
import { useSfx } from '@/app/hooks/use-sfx';
import { Flex } from '@/common/components/Flex';
import { CircleCheckIcon } from '@/common/components/icons/CircleCheckIcon';
import { CircleDashedPercentageIcon } from '@/common/components/icons/CircleDashedPercentageIcon';
import { MaximizeIcon } from '@/common/components/icons/MaximizeIcon';
import { MaximizeOffIcon } from '@/common/components/icons/MaximizeOffIcon';
import { PuzzleIcon } from '@/common/components/icons/PuzzleIcon';
import { SettingsIcon } from '@/common/components/icons/SettingsIcon';
import { ZoomInIcon } from '@/common/components/icons/ZoomInIcon';
import { ZoomOutIcon } from '@/common/components/icons/ZoomOutIcon';
import { useFullscreenInfo } from '@/common/hooks/use-fullscreen-info';
import { useGlobalListener } from '@/common/hooks/use-global-listener';
import { useImmutableCallback } from '@/common/hooks/use-immutable-callback';
import { useLocalStorageValue } from '@/common/hooks/use-local-storage-value';
import { usePrevious } from '@/common/hooks/use-previous';
import { WithClassName } from '@/common/types/react';
import { getWindow, isInsideDialog } from '@/common/utils/dom';
import { isDefined } from '@/common/utils/is';
import { IMAGE_ZONES_INFO } from '@/generated/mapInfo';
import zone3Image from '@/images/biomes/Forest.webp';
import zone2Image from '@/images/biomes/Grass.webp';
import zone5Image from '@/images/biomes/Mountain.webp';
import zone1Image from '@/images/biomes/Savanna.webp';
import zone6Image from '@/images/biomes/Snow.webp';
import zone4Image from '@/images/biomes/Swamp.webp';

type MapProps = WithClassName & {
  userInfo: AppKvakJournalUserData;
};

const ViewBoxInfo = z.object({
  offsetX: z.number(),
  offsetY: z.number(),
  zoom: z.number(),
});

type ViewBoxInfo = z.output<typeof ViewBoxInfo>;

type Point = {
  x: number;
  y: number;
};

const LEVEL_SIZE = 30;
const LEVEL_SIZE_MAX_SCREEN_PROPORTION = 0.5;
const SCREEN_MAP_MAX_PROPORTION = 3;
const ZONE_FOCUS_VIEW_BOX_PROPORTION = 3;
const ZOOM_DELTA = 1.1;
const PATTERN_TILE_SIZE = 5 * LEVEL_SIZE;

const getSetOrderNumber = (zone: number, set: number): number => {
  let zoneSetsCountBefore = 0;

  for (let z = 1; z < zone; z++) {
    zoneSetsCountBefore += SETS_IN_ZONES[z] ?? 0;
  }

  return zoneSetsCountBefore + set;
};

export const Map: FC<MapProps> = (props) => {
  const { className, userInfo } = props;

  const { value: lsViewBoxInfo, setValue: setLsViewBoxInfo } = useLocalStorageValue({
    key: 'mapData/viewBoxInfo',
    schema: ViewBoxInfo,
  });

  const { value: lsViewedIntroduction, setValue: setLsViewedIntroduction } = useLocalStorageValue({
    key: 'mapData/viewedIntroduction',
    schema: z.boolean(),
    defaultValue: false,
  });

  const { value: viewedNewZones, setValue: setViewedNewZones } = useLocalStorageValue({
    key: 'mapData/viewedNewZones',
    schema: z.array(z.number()),
    defaultValue: [],
  });

  const viewedIntroduction = lsViewedIntroduction || userInfo.setsInfo.some(({ isAttempted }) => isAttempted);
  const newZone = userInfo.availableZones.find(
    (zone) =>
      zone > 1 &&
      !viewedNewZones.includes(zone) &&
      userInfo.setsInfo.every((setInfo) => setInfo.zone !== zone || !setInfo.isAttempted),
  );
  const prevNewZone = usePrevious(newZone, null);

  const inProgressSetsCount = userInfo.setsInfo.filter((setInfo) => setInfo.isAttempted && !setInfo.isSolved).length;
  const solvedSetsCount = userInfo.setsInfo.filter((setInfo) => setInfo.isSolved).length;

  const [isHydrated, setIsHydrated] = useState(false);
  const [backgroundBox, setBackgroundBox] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  }>({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  });
  const [isZoomInEnabled, setIsZoomInEnabled] = useState(true);
  const [isZoomOutEnabled, setIsZoomOutEnabled] = useState(true);
  const [grabbed, setGrabbed] = useState(false);
  const settingsDialog = useDialog();
  const setNotAvailableDialog = useDialog({
    type: 'error',
  });
  const setDoesntExistDialog = useDialog({
    type: 'error',
  });
  const introductionDialog = useDialog();
  const newZoneDialog = useDialog();

  const mapRef = useRef<SVGSVGElement | null>(null);
  const contentRef = useRef<SVGGElement | null>(null);
  const pointerDownInfoRef = useRef<{
    point: Point;
    touchId: number;
    moved: boolean;
    viewBoxInfo: ViewBoxInfo;
  } | null>(null);
  const viewBoxInfoRef = useRef(lsViewBoxInfo);

  const fullscreenInfo = useFullscreenInfo();

  const tap2Sfx = useSfx('tap2');

  const levelPaths = (() => {
    const allPoints: number[][] = [];
    const setIds: string[] = [];
    const paths: {
      startIndex: number;
      endIndex: number;
      isDone: boolean;
    }[] = [];

    for (let zoneNumber = 1; zoneNumber <= ALL_ZONES_COUNT; zoneNumber++) {
      for (const { x, y } of IMAGE_ZONES_INFO[zoneNumber - 1].setsCoordinates) {
        allPoints.push([x, y]);
      }
    }

    const splinePoints = spline.points(allPoints);

    // for (let zoneNumber = 1; zoneNumber <= ALL_ZONES_COUNT; zoneNumber++) {
    for (const zoneNumber of userInfo.availableZones) {
      for (let setNumber = 1; setNumber <= (SETS_IN_ZONES[zoneNumber] ?? 0); setNumber++) {
        const pointIndex = setIds.length;
        const setId = `${zoneNumber}x${setNumber}`;
        const prevSetId = setIds.at(-1);
        const isDone =
          (userInfo.setsInfo.find(({ id }) => id === setId)?.isSolved ?? false) &&
          (!prevSetId || (userInfo.setsInfo.find(({ id }) => id === prevSetId)?.isSolved ?? false));
        // const isDone = Math.random() > 0.5;
        // const isDone = setIds.length % 2 === 0;

        const lastPath = paths.at(-1);

        if (lastPath) {
          lastPath.endIndex = pointIndex;
        }

        if (!lastPath || lastPath.isDone !== isDone) {
          paths.push({
            startIndex: Math.max(0, pointIndex - 1),
            endIndex: pointIndex,
            isDone,
          });
        }

        setIds.push(setId);
      }
    }

    return paths.map(({ startIndex, endIndex, isDone }, pathIndex) => ({
      path: spline.svgPath(
        spline.slice(splinePoints, startIndex, pathIndex === paths.length - 1 ? endIndex + 1 : endIndex),
      ),
      isDone,
    }));
  })();

  const getZoneViewBox = (zoneNumber: number): ViewBoxInfo | null => {
    const map = mapRef.current;
    const zoneElement = map?.querySelector(`[data-zone="${zoneNumber}"]`);

    if (!map || !(zoneElement instanceof SVGGElement)) {
      return null;
    }

    const mapBox = map.getBoundingClientRect();
    const zoneBox = zoneElement.getBBox();

    return {
      offsetX: zoneBox.x + zoneBox.width / 2,
      offsetY: zoneBox.y + zoneBox.height / 2,
      zoom: Math.min(
        mapBox.width / zoneBox.width / ZONE_FOCUS_VIEW_BOX_PROPORTION,
        mapBox.height / zoneBox.height / ZONE_FOCUS_VIEW_BOX_PROPORTION,
      ),
    };
  };

  const getZoomBounds = () => {
    const map = mapRef.current;
    const content = contentRef.current;

    if (!map || !content) {
      return {
        min: 0,
        max: Infinity,
      };
    }

    const mapBox = map.getBoundingClientRect();
    const contentBox = content.getBBox();

    return {
      min: Math.max(
        mapBox.width / contentBox.width / SCREEN_MAP_MAX_PROPORTION,
        mapBox.height / contentBox.height / SCREEN_MAP_MAX_PROPORTION,
      ),
      max: (Math.min(mapBox.width, mapBox.height) * LEVEL_SIZE_MAX_SCREEN_PROPORTION) / LEVEL_SIZE,
    };
  };

  const clampZoom = (zoom: number) => {
    const zoomBounds = getZoomBounds();

    return Math.max(zoomBounds.min, Math.min(zoomBounds.max, zoom));
  };

  const adjustViewBoxInfoIfNeeded = useImmutableCallback((viewBox?: ViewBoxInfo) => {
    const map = mapRef.current;
    const content = contentRef.current;

    viewBox = viewBox ?? viewBoxInfoRef.current ?? getZoneViewBox(1) ?? undefined;

    if (!map || !content || !viewBox) {
      return;
    }

    const mapBox = map.getBoundingClientRect();
    const contentBox = content.getBBox();

    const zoom = clampZoom(viewBox.zoom);
    const zoomBounds = getZoomBounds();

    const backgroundBox = {
      x: contentBox.x - (contentBox.width * (SCREEN_MAP_MAX_PROPORTION - 1)) / 2,
      y: contentBox.y - (contentBox.height * (SCREEN_MAP_MAX_PROPORTION - 1)) / 2,
      width: contentBox.width * SCREEN_MAP_MAX_PROPORTION,
      height: contentBox.height * SCREEN_MAP_MAX_PROPORTION,
    };

    const minOffsetX = backgroundBox.x + backgroundBox.width / 2 - (backgroundBox.width - mapBox.width / zoom) / 2;
    const maxOffsetX = backgroundBox.x + backgroundBox.width / 2 + (backgroundBox.width - mapBox.width / zoom) / 2;
    const minOffsetY = backgroundBox.y + backgroundBox.height / 2 - (backgroundBox.height - mapBox.height / zoom) / 2;
    const maxOffsetY = backgroundBox.y + backgroundBox.height / 2 + (backgroundBox.height - mapBox.height / zoom) / 2;
    const offsetX = Math.max(minOffsetX, Math.min(maxOffsetX, viewBox.offsetX));
    const offsetY = Math.max(minOffsetY, Math.min(maxOffsetY, viewBox.offsetY));

    viewBoxInfoRef.current = {
      zoom,
      offsetX,
      offsetY,
    };

    map.setAttribute(
      'viewBox',
      `${offsetX - mapBox.width / 2 / zoom} ${offsetY - mapBox.height / 2 / zoom} ${mapBox.width / zoom} ${mapBox.height / zoom}`,
    );

    setBackgroundBox((box) => (isEqual(backgroundBox, box) ? box : backgroundBox));
    setIsZoomInEnabled(viewBoxInfoRef.current.zoom !== zoomBounds.max);
    setIsZoomOutEnabled(viewBoxInfoRef.current.zoom !== zoomBounds.min);
  });

  const handlePointerDown = (event: ReactPointerEvent | ReactTouchEvent) => {
    if (pointerDownInfoRef.current || !viewBoxInfoRef.current) {
      return;
    }

    const eventOrTouch = 'touches' in event ? event.touches[0] : event;

    pointerDownInfoRef.current = {
      point: {
        x: eventOrTouch.clientX,
        y: eventOrTouch.clientY,
      },
      touchId: eventOrTouch instanceof Touch ? eventOrTouch.identifier : 0,
      moved: false,
      viewBoxInfo: viewBoxInfoRef.current,
    };

    setGrabbed(true);
  };

  const handlePointerMove = (event: PointerEvent | TouchEvent) => {
    if (!pointerDownInfoRef.current) {
      return;
    }

    const { point, touchId, viewBoxInfo } = pointerDownInfoRef.current;
    const eventOrTouch =
      'touches' in event ? Array.from(event.touches).find((touch) => touch.identifier === touchId) : event;

    if (!eventOrTouch) {
      return;
    }

    const deltaX = point.x - eventOrTouch.clientX;
    const deltaY = point.y - eventOrTouch.clientY;

    if (Math.hypot(deltaX, deltaY) > 4) {
      pointerDownInfoRef.current.moved = true;
    }

    adjustViewBoxInfoIfNeeded({
      ...viewBoxInfo,
      offsetX: viewBoxInfo.offsetX + deltaX / viewBoxInfo.zoom,
      offsetY: viewBoxInfo.offsetY + deltaY / viewBoxInfo.zoom,
    });
  };

  const handlePointerUp = (event: PointerEvent | TouchEvent) => {
    const pointerDownInfo = pointerDownInfoRef.current;

    if (!pointerDownInfo) {
      return;
    }

    if ('touches' in event && Array.from(event.touches).some((touch) => touch.identifier === pointerDownInfo.touchId)) {
      return;
    }

    pointerDownInfoRef.current = null;

    setGrabbed(false);
    setLsViewBoxInfo(viewBoxInfoRef.current);
  };

  const handleWheel = (event: WheelEvent) => {
    if (isInsideDialog()) {
      return;
    }

    const map = mapRef.current;
    const viewBoxInfo = viewBoxInfoRef.current;

    if (pointerDownInfoRef.current || !viewBoxInfo || !map) {
      return;
    }

    const mapBox = map.getBoundingClientRect();

    const newZoom = clampZoom(event.deltaY > 0 ? viewBoxInfo.zoom / ZOOM_DELTA : viewBoxInfo.zoom * ZOOM_DELTA);
    const deltaX = event.clientX - mapBox.x - mapBox.width / 2;
    const deltaY = event.clientY - mapBox.y - mapBox.height / 2;

    adjustViewBoxInfoIfNeeded({
      offsetX: viewBoxInfo.offsetX - (deltaX / newZoom - deltaX / viewBoxInfo.zoom),
      offsetY: viewBoxInfo.offsetY - (deltaY / newZoom - deltaY / viewBoxInfo.zoom),
      zoom: newZoom,
    });
  };

  const window = getWindow();

  useGlobalListener('resize', window, () => {
    adjustViewBoxInfoIfNeeded();
  });
  useGlobalListener('pointermove', window, handlePointerMove);
  useGlobalListener('touchmove', window, handlePointerMove);
  useGlobalListener('pointerup', window && !('ontouchstart' in window) ? window : null, (event) => {
    setTimeout(() => {
      handlePointerUp(event);
    }, 0);
  });
  useGlobalListener('touchend', window, handlePointerUp);
  useGlobalListener('wheel', window, handleWheel);

  useLayoutEffect(() => {
    setIsHydrated(true);
  }, []);

  useLayoutEffect(() => {
    adjustViewBoxInfoIfNeeded();
  }, [adjustViewBoxInfoIfNeeded]);

  useLayoutEffect(() => {
    if (!viewedIntroduction) {
      introductionDialog.open({
        withSfx: false,
      });
    }
  }, [introductionDialog, viewedIntroduction]);

  useLayoutEffect(() => {
    if (isDefined(newZone) && newZone !== prevNewZone) {
      newZoneDialog.open();
    }
  }, [newZone, newZoneDialog, prevNewZone]);

  return (
    <Flex className={clsx(styles.root, className)} direction="column">
      <Flex className={styles.mapContainer} direction="column">
        <svg
          ref={mapRef}
          className={clsx(styles.map, {
            [styles.grabbed]: grabbed,
          })}
          onPointerDown={handlePointerDown}
        >
          <defs>
            <filter id="fog">
              <feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="3" seed="8" />
              <feColorMatrix type="saturate" values="0" />
              <feComponentTransfer>
                <feFuncA type="table" tableValues="0 .35" />
              </feComponentTransfer>
              <feGaussianBlur stdDeviation="3" />
            </filter>

            {[zone1Image, zone2Image, zone3Image, zone4Image, zone5Image, zone6Image].map((image, zoneIndex) => (
              <image
                key={zoneIndex}
                id={`zoneImage-${zoneIndex + 1}`}
                href={image.src}
                width={PATTERN_TILE_SIZE}
                height={PATTERN_TILE_SIZE}
              />
            ))}

            {times(ALL_ZONES_COUNT, (zoneIndex) => (
              <pattern
                key={zoneIndex}
                id={`pattern-${zoneIndex + 1}`}
                width={PATTERN_TILE_SIZE}
                height={PATTERN_TILE_SIZE}
                patternUnits="userSpaceOnUse"
              >
                <use href={`#zoneImage-${zoneIndex + 1}`} width={PATTERN_TILE_SIZE} height={PATTERN_TILE_SIZE} />
              </pattern>
            ))}
          </defs>

          <rect {...backgroundBox} fill="#232" />
          <rect {...backgroundBox} filter="url(#fog)" />

          <g ref={contentRef}>
            <g>
              {IMAGE_ZONES_INFO.map((zone, zoneIndex) => {
                const zoneNumber = zoneIndex + 1;
                // const isHidden = !isHydrated;
                const isHidden = !viewedIntroduction || !isHydrated || !userInfo.availableZones.includes(zoneNumber);

                return (
                  <g
                    key={zoneNumber}
                    className={clsx(styles.zone, {
                      [styles.hidden]: isHidden,
                    })}
                    data-zone={zoneNumber}
                  >
                    <path
                      d={zone.mapPath}
                      stroke="#333"
                      fill={`url(#pattern-${zoneNumber})`}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                    />
                  </g>
                );
              })}
            </g>

            {viewedIntroduction &&
              isHydrated &&
              levelPaths.map(({ path, isDone }, index) => (
                <path
                  key={index}
                  d={path}
                  stroke={isDone ? '#0b0' : '#000'}
                  strokeDasharray={isDone ? undefined : '5 5'}
                  strokeWidth={isDone ? 3 : 1.5}
                  fill="none"
                />
              ))}

            <g>
              {IMAGE_ZONES_INFO.map((zone, zoneIndex) => {
                const zoneNumber = zoneIndex + 1;
                // const isHidden = !isHydrated;
                const isHidden = !viewedIntroduction || !isHydrated || !userInfo.availableZones.includes(zoneNumber);

                return (
                  <g
                    key={zoneNumber}
                    className={clsx(styles.zone, {
                      [styles.hidden]: isHidden,
                    })}
                  >
                    {zone.setsCoordinates.map(({ x, y }, setIndex) => {
                      const setNumber = setIndex + 1;
                      const setInfo = userInfo.setsInfo.find(({ id }) => id === `${zoneNumber}x${setNumber}`);
                      const isAvailable =
                        (!setInfo || setInfo.isAvailable) &&
                        (userInfo.availableSetsCount > 0 || setInfo?.isSolved || setInfo?.isAttempted);

                      return (
                        <Link
                          key={setNumber}
                          className={clsx(styles.set, {
                            [styles.isAvailable]: isAvailable,
                            [styles.isSolved]: setInfo?.isSolved,
                            [styles.isAttempted]: setInfo?.isAttempted,
                          })}
                          href={urls.level(zoneNumber, setNumber)}
                          onClick={(e) => {
                            if (pointerDownInfoRef.current?.moved) {
                              e.preventDefault();

                              return;
                            }

                            if (setInfo && !setInfo.isAvailable) {
                              e.preventDefault();

                              setDoesntExistDialog.open();

                              return;
                            }

                            if (userInfo.availableSetsCount === 0 && !setInfo?.isSolved && !setInfo?.isAttempted) {
                              e.preventDefault();

                              setNotAvailableDialog.open();

                              return;
                            }

                            tap2Sfx.play();
                          }}
                        >
                          <circle r={LEVEL_SIZE / 2} cx={x} cy={y} stroke="#000" />

                          <text x={x} y={y}>
                            {getSetOrderNumber(zoneNumber, setNumber)}
                          </text>
                        </Link>
                      );
                    })}
                  </g>
                );
              })}
            </g>
          </g>
        </svg>

        {viewedIntroduction && isHydrated && userInfo.setsInfo.some(({ isAttempted }) => isAttempted) && (
          <Flex className={styles.info} direction="column" gap={1}>
            <Flex gap={2} alignItems="center">
              <PuzzleIcon />

              <Text>
                Зон для решения: <b>{userInfo.availableSetsCount + inProgressSetsCount}</b>
              </Text>
            </Flex>

            <Flex gap={2} alignItems="center">
              <CircleDashedPercentageIcon />

              <Text>
                Зон в процессе: <b>{inProgressSetsCount}</b>
              </Text>
            </Flex>

            <Flex gap={2} alignItems="center">
              <CircleCheckIcon />

              <Text>
                Решенных зон: <b>{solvedSetsCount}</b>
              </Text>
            </Flex>
          </Flex>
        )}

        {viewedIntroduction && isHydrated && (
          <Flex className={styles.actions} direction="column" gap={2}>
            <button
              className={styles.action}
              disabled={!isZoomInEnabled}
              onClick={() => {
                if (viewBoxInfoRef.current) {
                  tap2Sfx.play();

                  adjustViewBoxInfoIfNeeded({
                    ...viewBoxInfoRef.current,
                    zoom: viewBoxInfoRef.current.zoom * ZOOM_DELTA,
                  });
                }
              }}
            >
              <ZoomInIcon />
            </button>

            <button
              className={styles.action}
              disabled={!isZoomOutEnabled}
              onClick={() => {
                if (viewBoxInfoRef.current) {
                  tap2Sfx.play();

                  adjustViewBoxInfoIfNeeded({
                    ...viewBoxInfoRef.current,
                    zoom: viewBoxInfoRef.current.zoom / ZOOM_DELTA,
                  });
                }
              }}
            >
              <ZoomOutIcon />
            </button>

            {fullscreenInfo.isSupported && (
              <button
                className={styles.action}
                disabled={fullscreenInfo.isBrowserFullscreen}
                onClick={() => {
                  tap2Sfx.play();

                  if (fullscreenInfo.isEnabled) {
                    document.exitFullscreen();
                  } else {
                    document.documentElement.requestFullscreen({
                      navigationUI: 'hide',
                    });
                  }
                }}
              >
                {fullscreenInfo.isEnabled ? <MaximizeOffIcon /> : <MaximizeIcon />}
              </button>
            )}

            <button
              className={styles.action}
              onClick={() => {
                settingsDialog.open();
              }}
            >
              <SettingsIcon />
            </button>
          </Flex>
        )}
      </Flex>

      <Dialog title="Настройки" width={600} {...settingsDialog.componentProps}>
        <SettingsDialogContent />
      </Dialog>

      <Dialog title="Зона недоступна" width={600} {...setNotAvailableDialog.componentProps}>
        <Text>
          В данный момент открыто слишком много зон. Каждый день вы можете открыть 1 дополнительную новую зону.
          Следующая зона появится завтра.
        </Text>
      </Dialog>

      <Dialog title="Зона не найдена" width={600} {...setDoesntExistDialog.componentProps}>
        <Text>В данный момент не можем найти зону, попробуйте вернуться позже.</Text>
      </Dialog>

      <Dialog open={introductionDialog.isOpen} title="Дневник Квака" width={600}>
        {isHydrated && (
          <Introduction
            onFinish={() => {
              setLsViewedIntroduction(true);
              introductionDialog.close({
                withSfx: false,
              });
            }}
          />
        )}
      </Dialog>

      <Dialog
        title="Поздравляем!"
        open={newZoneDialog.isOpen}
        width={600}
        onClose={() => {
          newZoneDialog.close();

          if (isDefined(newZone)) {
            setViewedNewZones((viewedNewZones) => [...viewedNewZones, newZone]);
          }
        }}
      >
        <Text>Открыт новый регион! Доступно новых зон: {SETS_IN_ZONES[newZone ?? 1]}.</Text>
      </Dialog>
    </Flex>
  );
};
