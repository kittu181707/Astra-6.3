import pause from 'lucide-static/icons/pause.svg?raw'
import next from 'lucide-static/icons/arrow-right.svg?raw'
import loud from 'lucide-static/icons/volume-2.svg?raw'
import muted from 'lucide-static/icons/volume-x.svg?raw'
import fullscreen from 'lucide-static/icons/maximize.svg?raw'
import exit from 'lucide-static/icons/minimize.svg?raw'
import gem from 'lucide-static/icons/gem.svg?raw'
import daily from 'lucide-static/icons/calendar-days.svg?raw'
import enter from 'lucide-static/icons/corner-down-left.svg?raw'
import settings from 'lucide-static/icons/settings-2.svg?raw'
import rotate from 'lucide-static/icons/rotate-ccw.svg?raw'
import echo from 'lucide-static/icons/rewind.svg?raw'
import close from 'lucide-static/icons/x.svg?raw'
import home from 'lucide-static/icons/house.svg?raw'
import play from 'lucide-static/icons/play.svg?raw'
import lock from 'lucide-static/icons/lock-keyhole.svg?raw'
import clock from 'lucide-static/icons/timer.svg?raw'
import help from 'lucide-static/icons/circle-help.svg?raw'
import list from 'lucide-static/icons/layers.svg?raw'
import zap from 'lucide-static/icons/zap.svg?raw'
import check from 'lucide-static/icons/check.svg?raw'
import down from 'lucide-static/icons/chevron-down.svg?raw'
import plate from 'lucide-static/icons/diamond.svg?raw'
import door from 'lucide-static/icons/door-open.svg?raw'
import target from 'lucide-static/icons/crosshair.svg?raw'
import camera from 'lucide-static/icons/camera.svg?raw'
import link from 'lucide-static/icons/link.svg?raw'
import copy from 'lucide-static/icons/copy.svg?raw'
import info from 'lucide-static/icons/info.svg?raw'

const icons={link,copy,camera,pause,next,loud,muted,fullscreen,exit,gem,daily,enter,settings,rotate,echo,close,home,play,lock,clock,help,list,zap,check,down,plate,door,target,info}
export type Icon=keyof typeof icons
export const icon=(id:Icon)=>icons[id].replace('<svg','<svg aria-hidden="true" focusable="false"').replace(/<!--[\s\S]*?-->/,'')
export const doubleTake=`<svg viewBox="0 0 456 229" class="wordmark" aria-label="Double Take" role="img">
  <g fill-rule="evenodd" transform="translate(46,3) skewX(-11)">
    <g fill="#fff6e5">
      <path d="M0 0H49L63 14V78L49 92H0ZM24 19V73H36L39 70V22L36 19Z"/>
      <path d="M83 0H122L134 12V80L122 92H83L71 80V12ZM98 19L95 22V70L98 73H107L110 70V22L107 19Z"/>
      <path d="M142 0H166V70L169 73H178L181 70V0H205V80L193 92H154L142 80Z"/>
      <path d="M213 0H265L276 11V36L266 45L277 54V81L266 92H213ZM237 18V37H249L252 34V21L249 18ZM237 54V74H250L253 71V57L250 54Z"/>
      <path d="M285 0H309V72H337V92H285ZM344 0H400V20H368V36H396V55H368V72H400V92H344Z"/>
    </g>
    <g fill="#ff5426" transform="translate(0,100)">
      <path d="M0 0H98L93 27H66V124H32V27H0Z"/>
      <path d="M106 0H154L183 124H148L144 103H115L111 124H77ZM129 23L119 78H140Z"/>
      <path d="M191 0H224V47L253 0H291L250 58L287 124H248L224 72V124H191Z"/>
      <path d="M299 0H400V27H333V49H391V74H333V97H400V124H299Z"/>
    </g>
  </g>
</svg>`
