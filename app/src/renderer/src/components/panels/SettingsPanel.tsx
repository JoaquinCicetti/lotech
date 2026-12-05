import { Collapsible } from '@renderer/components/ui/collapsible'
import { useMachine } from '@renderer/hooks/useMachine'
import { useTheme } from '@renderer/hooks/useTheme'
import {
  updateDelays,
  updateDosing,
  updateElevator,
  updateLoadCell,
  updateProximity,
  updateTimeouts,
} from '@renderer/serial/serialCommands'
import { useSettingsStore } from '@renderer/store/settingsStore'
import { DelaySettings, HardwareTimeouts, WeightFilterSettings } from '@renderer/types'
import {
  ArrowRightFromLine,
  ArrowsUpFromLine,
  Blend,
  CircleDot,
  Lightbulb,
  LoaderPinwheel,
  Lock,
  Moon,
  Scale,
  Sun,
  Unplug,
} from 'lucide-react'
import React, { useState } from 'react'
import { ConfirmDialog } from '../ConfirmDialog'
import { MAX_LOT_SIZE } from '../LotNumberDialog'
import { Button } from '../ui/button'
import { LEDControlPanel } from './LEDControlPanel'
import { SettingField, SettingFieldProps } from './SettingField'

type FieldText = Pick<SettingFieldProps, 'label' | 'help'> &
  Partial<Pick<SettingFieldProps, 'min' | 'max' | 'step'>>

interface SettingsPanelProps {
  onDisconnect: () => Promise<void>
}

export const SettingsPanel: React.FC<SettingsPanelProps> = (props) => {
  const { onDisconnect } = props
  const s = useSettingsStore()
  const { can, status } = useMachine()
  const { theme, toggleTheme } = useTheme()
  const [isLeaving, setIsLeaving] = useState(false)
  const disabled = !can.settings

  const delay = (key: keyof DelaySettings, text: FieldText): React.ReactNode => (
    <SettingField
      unit="ms"
      min={100}
      max={10_000}
      step={100}
      {...text}
      disabled={disabled}
      value={s.delays[key]}
      onCommit={(value) => {
        s.updateDelay(key, value)
        void updateDelays({ ...s.delays, [key]: value })
      }}
    />
  )

  const timeout = (key: keyof HardwareTimeouts, max: number): React.ReactNode => (
    <SettingField
      label="Tiempo máximo encendido"
      help="Protección: se apaga solo para no sobrecalentarse."
      unit="ms"
      min={1000}
      max={max}
      step={500}
      disabled={disabled}
      value={s.timeouts[key]}
      onCommit={(value) => {
        s.updateTimeout(key, value)
        void updateTimeouts({ ...s.timeouts, [key]: value })
      }}
    />
  )

  const filter = (
    key: keyof WeightFilterSettings,
    text: FieldText & Pick<SettingFieldProps, 'min' | 'max' | 'step'>,
    unit = 'g'
  ): React.ReactNode => (
    <SettingField
      {...text}
      unit={unit}
      disabled={disabled}
      value={s.weightFilter[key]}
      onCommit={(value) => s.updateWeightFilter(key, value)}
    />
  )

  const commitDosing = (change: Partial<typeof s.dosing>): void => {
    const next = { ...s.dosing, ...change }
    s.setDosing(next)
    void updateDosing(next.wheelDivisions, next.lotSize, next.motorSpeed)
  }
  const commitProximity = (change: Partial<typeof s.proximity>): void => {
    const next = { ...s.proximity, ...change }
    s.setProximity(next)
    void updateProximity(next.minProximity, next.maxProximity)
  }
  const commitLoadCell = (change: Partial<typeof s.loadCell>): void => {
    const next = { ...s.loadCell, ...change }
    s.setLoadCell(next)
    void updateLoadCell(next.calibrationFactor, next.deadband)
  }

  return (
    <div>
      {disabled && (
        <p className="bg-muted flex items-center gap-2 px-4 py-3 text-sm">
          <Lock className="size-4 shrink-0" aria-hidden />
          Se puede cambiar cuando no haya un lote en curso y la máquina responda.
        </p>
      )}

      <Collapsible title="Elevador" icon={<ArrowsUpFromLine className="size-4" />}>
        {delay('elevUp', {
          label: 'Tiempo máximo de subida',
          help: 'Si no llega en este tiempo, el lote se detiene.',
          min: 1000,
          max: 20_000,
        })}
        {delay('elevDown', {
          label: 'Tiempo máximo de bajada',
          help: 'Si no llega en este tiempo, el lote se detiene.',
          min: 1000,
          max: 20_000,
        })}
        <SettingField
          label="Distancia con el elevador arriba"
          help="Lo que mide el sensor en el tope superior."
          unit="mm"
          min={50}
          max={120}
          step={1}
          disabled={disabled}
          value={s.proximity.maxProximity}
          onCommit={(maxProximity) => commitProximity({ maxProximity })}
        />
        <SettingField
          label="Distancia con el elevador abajo"
          help="Lo que mide el sensor en el tope inferior."
          unit="mm"
          min={121}
          max={400}
          step={1}
          disabled={disabled}
          value={s.proximity.minProximity}
          onCommit={(minProximity) => commitProximity({ minProximity })}
        />
        <SettingField
          label="Velocidad"
          help="Del motor del elevador."
          unit="pasos/s"
          min={s.elevator.minSpeed}
          max={s.elevator.maxSpeed}
          step={10}
          disabled={disabled}
          value={s.elevator.speed}
          onCommit={(speed) => {
            s.updateElevator('speed', speed)
            void updateElevator(speed)
          }}
        />
      </Collapsible>

      <Collapsible title="Rueda dosificadora" icon={<LoaderPinwheel className="size-4" />}>
        <SettingField
          label="Pastillas por lote"
          help="También se puede cambiar al iniciar cada lote."
          min={1}
          max={MAX_LOT_SIZE}
          step={1}
          disabled={disabled}
          value={s.dosing.lotSize}
          onCommit={(lotSize) => commitDosing({ lotSize: Math.round(lotSize) })}
        />
        <SettingField
          label="Compartimentos de la rueda"
          help="Cuéntelos en la rueda instalada."
          min={1}
          max={64}
          step={1}
          disabled={disabled}
          value={s.dosing.wheelDivisions}
          onCommit={(wheelDivisions) =>
            commitDosing({ wheelDivisions: Math.round(wheelDivisions) })
          }
        />
        <SettingField
          label="Velocidad"
          help="De giro de la rueda."
          unit="rad/s"
          min={0.1}
          max={4}
          step={0.1}
          disabled={disabled}
          value={s.dosing.motorSpeed ?? 2}
          onCommit={(motorSpeed) => commitDosing({ motorSpeed })}
        />
        {delay('settle', {
          label: 'Espera después de dosificar',
          help: 'Para que la pastilla quede quieta en la balanza.',
        })}
      </Collapsible>

      <Collapsible title="Balanza" icon={<Scale className="size-4" />}>
        {delay('weight', {
          label: 'Tiempo máximo de pesaje',
          help: 'Si el peso no se estabiliza, el lote sigue y avisa.',
        })}
        <SettingField
          label="Factor de calibración"
          help="Convierte la lectura de la celda a gramos."
          min={100}
          max={10_000}
          step={10}
          disabled={disabled}
          value={s.loadCell.calibrationFactor}
          onCommit={(calibrationFactor) => commitLoadCell({ calibrationFactor })}
        />
        <SettingField
          label="Cambio mínimo"
          help="Ignora variaciones de peso menores."
          unit="g"
          min={0.001}
          max={1}
          step={0.001}
          disabled={disabled}
          value={s.loadCell.deadband}
          onCommit={(deadband) => commitLoadCell({ deadband })}
        />

        <div className="space-y-4 border-t pt-4">
          <div>
            <h3 className="text-sm font-semibold">Ajuste del peso mostrado</h3>
            <p className="text-muted-foreground text-xs">
              Cambia lo que se ve y lo que se guarda en el reporte. Un peso fuera de la tolerancia
              se guarda como 0 o como el objetivo, según cuál esté más cerca.
            </p>
          </div>
          {filter('targetWeight', {
            label: 'Peso objetivo',
            help: 'De cada pastilla.',
            min: 0.1,
            max: 5,
            step: 0.001,
          })}
          {filter('tolerance', {
            label: 'Tolerancia (±)',
            help: 'Alrededor del objetivo.',
            min: 0.01,
            max: 0.5,
            step: 0.001,
          })}
          {filter('zeroThreshold', {
            label: 'Umbral de cero',
            help: 'Los pesos menores se muestran como 0.',
            min: 0.001,
            max: 0.2,
            step: 0.001,
          })}
          {filter(
            'compressionFactor',
            {
              label: 'Acercar al objetivo',
              help: '1 muestra la medición sin acercarla.',
              min: 1,
              max: 10,
              step: 0.1,
            },
            'veces'
          )}
        </div>
      </Collapsible>

      <Collapsible title="Empuja pastilla" icon={<ArrowRightFromLine className="size-4" />}>
        {delay('transfer', { label: 'Tiempo de empuje', help: 'De la balanza al frasco.' })}
        {timeout('transferMax', 30_000)}
      </Collapsible>

      <Collapsible title="Molinillo" icon={<Blend className="size-4" />}>
        {delay('grind', { label: 'Tiempo de molienda', help: 'Por lote.', max: 20_000 })}
        {timeout('grinderMax', 120_000)}
      </Collapsible>

      <Collapsible title="Empuja tapa" icon={<CircleDot className="size-4" />}>
        {delay('cap', { label: 'Tiempo de empuje', help: 'Para colocar la tapa.' })}
        {timeout('capMax', 30_000)}
      </Collapsible>

      <Collapsible title="Luces" icon={<Lightbulb className="size-4" />}>
        <LEDControlPanel disabled={disabled} />
      </Collapsible>

      <div className="flex flex-wrap gap-2 p-4">
        <Button size="lg" variant="outline" onClick={toggleTheme}>
          {theme === 'dark' ? <Sun /> : <Moon />}
          {theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}
        </Button>
        <Button
          size="lg"
          variant="outline"
          onClick={() =>
            ['running', 'starting', 'stopping'].includes(status.kind)
              ? setIsLeaving(true)
              : void onDisconnect()
          }
        >
          <Unplug /> Desconectar
        </Button>
      </div>

      <ConfirmDialog
        open={isLeaving}
        onClose={() => setIsLeaving(false)}
        title="¿Desconectar con la máquina en marcha?"
        description="Desconectar no detiene la máquina. El lote sigue solo y desde aquí no podrá verlo ni pararlo."
        actions={[{ label: 'Desconectar igual', onSelect: () => void onDisconnect() }]}
      />
    </div>
  )
}
