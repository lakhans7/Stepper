import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface HeatmapCell {
  date: string;
  /** 0 = no data / lowest, 4 = highest activity band. */
  level: 0 | 1 | 2 | 3 | 4;
}

export interface HeatmapProps {
  /** Ordered ascending by date; grouped into 7-row (Mon-Sun) week columns. */
  cells: HeatmapCell[];
  onCellPress?: (date: string) => void;
  cellSize?: number;
  accessibilityLabel?: string;
}

const LEVEL_LABEL = ['no data', 'low activity', 'some activity', 'good activity', 'goal achieved'];

/** GitHub-contribution-style grid for the Year view, using colors.heatmapScale. */
export const Heatmap: React.FC<HeatmapProps> = ({ cells, onCellPress, cellSize = 12, accessibilityLabel }) => {
  const { colors, radii } = useTheme();
  const columns: HeatmapCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    columns.push(cells.slice(i, i + 7));
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={accessibilityLabel ?? 'Yearly activity heatmap'}
    >
      <View style={styles.row}>
        {columns.map((column, colIndex) => (
          <View key={colIndex} style={{ marginRight: 3 }}>
            {column.map((cell) => {
              const swatch = (
                <View
                  style={{
                    width: cellSize,
                    height: cellSize,
                    marginBottom: 3,
                    borderRadius: radii.sm / 3,
                    backgroundColor: colors.heatmapScale[cell.level],
                  }}
                />
              );
              if (!onCellPress) {
                return <View key={cell.date}>{swatch}</View>;
              }
              return (
                <Pressable
                  key={cell.date}
                  onPress={() => onCellPress(cell.date)}
                  accessibilityRole="button"
                  accessibilityLabel={`${cell.date}: ${LEVEL_LABEL[cell.level]}`}
                >
                  {swatch}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
});
