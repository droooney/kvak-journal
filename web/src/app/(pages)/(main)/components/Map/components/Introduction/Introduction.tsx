import { FC } from 'react';

import { Button } from '@/app/components/Button';
import { DialogActions } from '@/app/components/DialogActions';
import { Text } from '@/app/components/Text';
import { Flex } from '@/common/components/Flex';
import { WithClassName } from '@/common/types/react';

type IntroductionProps = WithClassName & {
  onFinish: () => unknown;
};

export const Introduction: FC<IntroductionProps> = (props) => {
  const { className, onFinish } = props;

  return (
    <Flex className={className} direction="column" gap={4} childMinSize="unset">
      <Text>
        Если вы читаете эти строки, значит, вы нашли дневник моего отца Квака. Или, по крайней мере, то немногое, что от
        него осталось.
      </Text>

      <Text>
        Мой отец был великой лягушкой — настолько великой, что легенды о нем слагали еще при его жизни. Он сделал многое
        для нашего леса, благодаря чему мы сейчас живем в мире и спокойствии. Не то, что в былые времена, о которых я
        наслышана только из историй других животных, ведь я тогда едва появилась на этот свет.
      </Text>

      <Text>
        Теперь же моя жизнь уже подходит к концу, и большую ее часть я потратила на поиски страниц этого дневника. Но я
        не жалею ни единой секунды, ведь теперь и другие смогут узнать реальную историю моего отца.
      </Text>

      <Text>Но есть одна загвоздка.</Text>

      <Text>
        Отец очень любил различные загадки и ребусы, поэтому так просто его дневник, к сожалению, не прочесть. Каждая
        страница зашифрована сложными головоломками, чтобы только самый достойный смог узнать, что действительно
        произошло в том судьбоносном путешествии.
      </Text>

      <Text>
        К моему великому разочарованию, отведенного мне времени осталось слишком мало для их решения. Поэтому эта
        тяжелая ноша переходит к вам — тому, кто нашел этот дневник после моей смерти.
      </Text>

      <Text>Ну а я с вами прощаюсь. И удачи в расшифровке!</Text>

      <Text fontStyle="italic">Квакуша, дочь великого Квака</Text>

      <DialogActions>
        <Button onClick={onFinish}>Начать</Button>
      </DialogActions>
    </Flex>
  );
};
