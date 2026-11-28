import { useText } from './i18n';

export function ModelNotes() {
  const { tx } = useText();
  return (
    <section className="card notes" aria-labelledby="h-notes">
      <details>
        <summary>
          <h2 id="h-notes">{tx('About the Model', '关于播放与分析模型')}</h2>
        </summary>
        <h3>{tx('Sound', '声音')}</h3>
        <p>
          {tx(
            'The piano is synthesized in the browser with the Web Audio API: a two-operator FM tone for the chords and a bass built from its first four harmonics, so the bass pitch comes through on small speakers. It is not a recorded piano.',
            '钢琴音色通过浏览器的 Web Audio API 实时合成。和弦采用双算子调频合成，低音使用前四个谐波，让小型扬声器也能清楚传达低音音高。',
          )}
        </p>
        <h3>{tx('Meter and rhythm', '拍号与节奏')}</h3>
        <p>
          {tx(
            "Each chord lasts a whole number of beats, one bar unless you change it, and may have a rest before it. Nothing plays during a rest; the beat keeps counting. A chord's length is kept as a share of a bar, so when you change the meter a one-bar chord stays one bar and a half-bar chord stays half a bar, rounded to the nearest beat. The accompaniment pattern follows the meter's beats, and every chord change sounds its bass and chord together. Each loop starts again on beat 1, so if the chords do not fill the last bar, that bar is played short.",
            '每个和弦的时值为整数拍，默认为一小节，前面可加休止。休止期间保持计拍。时值按小节的比例保存，换拍号后，一小节仍是一小节，半小节仍按半小节计算并舍入到最近的一拍。伴奏型随拍号分组，每次换和弦都会触发低音和和弦伴奏。每轮循环从第一拍开始，如果最后一小节没填满，就提前进入下一轮。',
          )}
        </p>
        <p>
          {tx(
            "Time is counted in eighth-note pulses. Simple meters (2/4, 3/4, 4/4, 5/4) split each beat into two pulses; compound meters (6/8, 9/8, 12/8) split each beat into three, and their tempo counts dotted quarter notes. 7/8 groups its pulses 2 + 2 + 3 and counts its tempo in quarter notes. The downbeat is played loudest, the meter's other strong beats next, and the pulses between beats softest.",
            '系统以八分音符为最小计时单位。2/4、3/4、4/4 和 5/4 每拍分为两个八分音符。复拍子 6/8、9/8 和 12/8 则每拍分为三个八分音符，以附点四分音符计速。7/8 按 2 + 2 + 3 分组，以四分音符计速。每小节的第一拍最重，其他重拍次之，拍间细分最轻。',
          )}
        </p>
        <h3>{tx('Voicing', '和弦配置')}</h3>
        <p>
          {tx(
            'Smooth voicing searches the chord tones between G3 and A5 for the set that moves the upper voices the fewest total semitones from the previous chord, while keeping them close together. Block voicing stacks each chord upward from its root near middle C, with no voice leading.',
            '平滑配置在 G3 与 A5 之间选取和弦音，尽量减少上方声部相对前一个和弦移动的总半音数，并让声部相互靠近。柱式配置在中央 C 附近由低到高堆叠和弦音，独立安排每个和弦的配置。',
          )}
        </p>
        <h3>{tx('Tension and next-chord hints', '张力与后续和弦提示')}</h3>
        <p>
          {tx(
            'Tension values (0 to 100) are illustrative scores, not measurements. Each chord starts from a value for its function (tonic low, dominant high), and 7ths, suspensions and inversions add to it. The "often next" hints follow common-practice tendencies, such as V moving to I or vi; any chord can follow any other.',
            '0 到 100 的张力分数用于示意。基本分取决于和声功能，主功能较低，属功能较高。七音、挂留和转位会增加分数。「常见接续」反映传统和声的常见倾向，例如 V 接 I 或 vi。你可以自由串联任何和弦。',
          )}
        </p>
        <h3>{tx('Spelling and the circle of fifths', '音名拼写与五度圈')}</h3>
        <p>
          {tx(
            "Notes are spelled from the key's scale, so a key uses one letter per scale degree (F♯ in D major, G♭ in E♭ minor). On the circle, major keys sit on the outer ring and their relative minors on the inner ring. Your progression's roots are marked on their wedges; a diminished chord is marked on the minor wedge with the same root (B° on Bm). Show your progression turns the marks and arrows off and on.",
            '音名根据所在调的音阶拼写，每个音级使用不同的字母，例如 D 大调中的 F♯ 和 E♭ 小调中的 G♭。五度圈外环是大调，内环是对应的关系小调。和弦根音标在相应的扇区，减和弦标在同根音的小三和弦扇区，例如 B° 标在 Bm 上。「显示和弦进行」可切换标记与箭头。',
          )}
        </p>
      </details>
    </section>
  );
}
