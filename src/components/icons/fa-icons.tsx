'use client';

import * as React from 'react';
import { FontAwesomeIcon, type FontAwesomeIconProps } from '@fortawesome/react-fontawesome';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faAlignLeft,
  faAnglesLeft,
  faAnglesRight,
  faArrowDown,
  faArrowLeft,
  faArrowRight,
  faArrowTrendDown,
  faArrowTrendUp,
  faArrowUp,
  faArrowUpRightFromSquare,
  faArrowsRotate,
  faArrowsUpDown,
  faAward,
  faBagShopping,
  faBars,
  faBarsStaggered,
  faBell,
  faBolt,
  faBox,
  faBoxOpen,
  faBuilding,
  faBullseye,
  faCalendar,
  faCamera,
  faCartShopping,
  faChartColumn,
  faChartLine,
  faChartSimple,
  faCheck,
  faChevronDown,
  faChevronLeft,
  faChevronRight,
  faChevronUp,
  faCircleCheck,
  faCircleExclamation,
  faCircleInfo,
  faCircleXmark,
  faClock,
  faCloud,
  faCoins,
  faCopy,
  faCreditCard,
  faCrown,
  faDatabase,
  faDesktop,
  faDollarSign,
  faDownload,
  faEllipsis,
  faEllipsisVertical,
  faEnvelope,
  faEye,
  faEyeSlash,
  faFileCircleCheck,
  faFileExcel,
  faFileLines,
  faFileVideo,
  faFilm,
  faFilter,
  faFire,
  faFlag,
  faFloppyDisk,
  faFolderOpen,
  faFolderTree,
  faFont,
  faGaugeHigh,
  faGear,
  faGift,
  faGlobe,
  faHashtag,
  faHeart,
  faHouse,
  faImage,
  faIndianRupeeSign,
  faKey,
  faLanguage,
  faLayerGroup,
  faLink,
  faList,
  faLocationDot,
  faLock,
  faMagnifyingGlass,
  faMessage,
  faMicrochip,
  faMinus,
  faMobileScreenButton,
  faMoneyBillWave,
  faPalette,
  faPaperPlane,
  faPen,
  faPenToSquare,
  faPercent,
  faPhone,
  faPlay,
  faPlus,
  faPowerOff,
  faPrint,
  faReceipt,
  faRightFromBracket,
  faRotateLeft,
  faRotateRight,
  faRuler,
  faShareNodes,
  faShield,
  faShieldHalved,
  faShip,
  faSliders,
  faSpinner,
  faSquare,
  faSquareCheck,
  faStar,
  faStore,
  faSun,
  faTableCells,
  faTag,
  faThumbsUp,
  faTicket,
  faTowerBroadcast,
  faTrash,
  faTriangleExclamation,
  faTruck,
  faUpload,
  faUser,
  faUserCheck,
  faUsers,
  faVolumeHigh,
  faWallet,
  faWandMagicSparkles,
  faWeightScale,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { cn } from '@/lib/utils';

export interface FaIconWrapperProps extends Omit<React.SVGProps<SVGSVGElement>, 'children' | 'mask'> {
  size?: number | string;
  strokeWidth?: number | string;
}

export type LucideIcon = React.ComponentType<FaIconWrapperProps>;

function createFaIcon(icon: IconDefinition) {
  const Component = ({ className, size, style, color, strokeWidth: _sw, ...rest }: FaIconWrapperProps) => {
    const sizeStyle = (size != null ? { width: size, height: size, ...style } : style) as FontAwesomeIconProps['style'];
    return (
      <FontAwesomeIcon
        icon={icon}
        color={color}
        style={sizeStyle}
        className={cn('inline-block shrink-0', className)}
        {...rest}
      />
    );
  };
  return Component;
}

export const Activity = createFaIcon(faChartLine);
export const AlertCircle = createFaIcon(faCircleExclamation);
export const AlertTriangle = createFaIcon(faTriangleExclamation);
export const AlignLeft = createFaIcon(faAlignLeft);
export const ArrowDown = createFaIcon(faArrowDown);
export const ArrowDownRight = createFaIcon(faArrowTrendDown);
export const ArrowLeft = createFaIcon(faArrowLeft);
export const ArrowRight = createFaIcon(faArrowRight);
export const ArrowUp = createFaIcon(faArrowUp);
export const ArrowUpDown = createFaIcon(faArrowsUpDown);
export const ArrowUpRight = createFaIcon(faArrowUpRightFromSquare);
export const Award = createFaIcon(faAward);
export const Banknote = createFaIcon(faMoneyBillWave);
export const BarChart2 = createFaIcon(faChartSimple);
export const BarChart3 = createFaIcon(faChartColumn);
export const Bell = createFaIcon(faBell);
export const Box = createFaIcon(faBox);
export const BrainCircuit = createFaIcon(faMicrochip);
export const Building2 = createFaIcon(faBuilding);
export const Calendar = createFaIcon(faCalendar);
export const Camera = createFaIcon(faCamera);
export const Check = createFaIcon(faCheck);
export const CheckCircle = createFaIcon(faCircleCheck);
export const CheckCircle2 = createFaIcon(faCircleCheck);
export const CheckIcon = createFaIcon(faCheck);
export const CheckSquare = createFaIcon(faSquareCheck);
export const ChevronDown = createFaIcon(faChevronDown);
export const ChevronDownIcon = createFaIcon(faChevronDown);
export const ChevronLeft = createFaIcon(faChevronLeft);
export const ChevronRight = createFaIcon(faChevronRight);
export const ChevronRightIcon = createFaIcon(faChevronRight);
export const ChevronUpIcon = createFaIcon(faChevronUp);
export const ChevronsLeft = createFaIcon(faAnglesLeft);
export const ChevronsRight = createFaIcon(faAnglesRight);
export const CircleCheckIcon = createFaIcon(faCircleCheck);
export const Clock = createFaIcon(faClock);
export const Cloud = createFaIcon(faCloud);
export const Coins = createFaIcon(faCoins);
export const Copy = createFaIcon(faCopy);
export const CreditCard = createFaIcon(faCreditCard);
export const Crown = createFaIcon(faCrown);
export const Database = createFaIcon(faDatabase);
export const DollarSign = createFaIcon(faDollarSign);
export const Download = createFaIcon(faDownload);
export const Edit = createFaIcon(faPenToSquare);
export const Edit2 = createFaIcon(faPen);
export const ExternalLink = createFaIcon(faArrowUpRightFromSquare);
export const Eye = createFaIcon(faEye);
export const EyeOff = createFaIcon(faEyeSlash);
export const FileCheck = createFaIcon(faFileCircleCheck);
export const FileSpreadsheet = createFaIcon(faFileExcel);
export const FileText = createFaIcon(faFileLines);
export const FileVideo = createFaIcon(faFileVideo);
export const Film = createFaIcon(faFilm);
export const Filter = createFaIcon(faFilter);
export const Flag = createFaIcon(faFlag);
export const Flame = createFaIcon(faFire);
export const FolderOpen = createFaIcon(faFolderOpen);
export const FolderTree = createFaIcon(faFolderTree);
export const Gift = createFaIcon(faGift);
export const Globe = createFaIcon(faGlobe);
export const Grid3X3 = createFaIcon(faTableCells);
export const Hash = createFaIcon(faHashtag);
export const Heart = createFaIcon(faHeart);
export const Home = createFaIcon(faHouse);
export const Image = createFaIcon(faImage);
export const IndianRupee = createFaIcon(faIndianRupeeSign);
export const Info = createFaIcon(faCircleInfo);
export const InfoIcon = createFaIcon(faCircleInfo);
export const Key = createFaIcon(faKey);
export const Languages = createFaIcon(faLanguage);
export const Layers = createFaIcon(faLayerGroup);
export const LayoutDashboard = createFaIcon(faGaugeHigh);
export const Link = createFaIcon(faLink);
export const List = createFaIcon(faList);
export const ListCollapse = createFaIcon(faBarsStaggered);
export const Loader2 = createFaIcon(faSpinner);
export const Loader2Icon = createFaIcon(faSpinner);
export const Lock = createFaIcon(faLock);
export const LogOut = createFaIcon(faRightFromBracket);
export const Mail = createFaIcon(faEnvelope);
export const MapPin = createFaIcon(faLocationDot);
export const Menu = createFaIcon(faBars);
export const MessageSquare = createFaIcon(faMessage);
export const Minus = createFaIcon(faMinus);
export const Monitor = createFaIcon(faDesktop);
export const MoreHorizontal = createFaIcon(faEllipsis);
export const MoreVertical = createFaIcon(faEllipsisVertical);
export const OctagonXIcon = createFaIcon(faCircleXmark);
export const Package = createFaIcon(faBoxOpen);
export const Palette = createFaIcon(faPalette);
export const Percent = createFaIcon(faPercent);
export const Phone = createFaIcon(faPhone);
export const Play = createFaIcon(faPlay);
export const Plus = createFaIcon(faPlus);
export const Power = createFaIcon(faPowerOff);
export const Printer = createFaIcon(faPrint);
export const Radio = createFaIcon(faTowerBroadcast);
export const Receipt = createFaIcon(faReceipt);
export const RefreshCcw = createFaIcon(faArrowsRotate);
export const RefreshCw = createFaIcon(faArrowsRotate);
export const RotateCcw = createFaIcon(faRotateLeft);
export const RotateCw = createFaIcon(faRotateRight);
export const Ruler = createFaIcon(faRuler);
export const Save = createFaIcon(faFloppyDisk);
export const Search = createFaIcon(faMagnifyingGlass);
export const SearchIcon = createFaIcon(faMagnifyingGlass);
export const Send = createFaIcon(faPaperPlane);
export const Settings = createFaIcon(faGear);
export const Settings2 = createFaIcon(faSliders);
export const Share2 = createFaIcon(faShareNodes);
export const Shield = createFaIcon(faShield);
export const ShieldAlert = createFaIcon(faShieldHalved);
export const ShieldCheck = createFaIcon(faShieldHalved);
export const Ship = createFaIcon(faShip);
export const ShoppingBag = createFaIcon(faBagShopping);
export const ShoppingCart = createFaIcon(faCartShopping);
export const Sliders = createFaIcon(faSliders);
export const SlidersHorizontal = createFaIcon(faSliders);
export const Smartphone = createFaIcon(faMobileScreenButton);
export const Sparkles = createFaIcon(faWandMagicSparkles);
export const Square = createFaIcon(faSquare);
export const Star = createFaIcon(faStar);
export const Store = createFaIcon(faStore);
export const Sun = createFaIcon(faSun);
export const Tag = createFaIcon(faTag);
export const Target = createFaIcon(faBullseye);
export const ThumbsUp = createFaIcon(faThumbsUp);
export const Ticket = createFaIcon(faTicket);
export const Trash2 = createFaIcon(faTrash);
export const TrendingDown = createFaIcon(faArrowTrendDown);
export const TrendingUp = createFaIcon(faArrowTrendUp);
export const TriangleAlertIcon = createFaIcon(faTriangleExclamation);
export const Truck = createFaIcon(faTruck);
export const Type = createFaIcon(faFont);
export const Upload = createFaIcon(faUpload);
export const User = createFaIcon(faUser);
export const UserCheck = createFaIcon(faUserCheck);
export const Users = createFaIcon(faUsers);
export const Volume2 = createFaIcon(faVolumeHigh);
export const Wallet = createFaIcon(faWallet);
export const Weight = createFaIcon(faWeightScale);
export const X = createFaIcon(faXmark);
export const XCircle = createFaIcon(faCircleXmark);
export const XIcon = createFaIcon(faXmark);
export const Zap = createFaIcon(faBolt);
